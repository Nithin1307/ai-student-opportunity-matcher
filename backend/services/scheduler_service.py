from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger
from datetime import datetime
import asyncio
from app.services.linkedin_service import linkedin_service
from database import SessionLocal
from app.models.user import Opportunity

class SchedulerService:
    def __init__(self):
        self.scheduler = BackgroundScheduler()
        self.is_running = False
    
    def start(self):
        if not self.is_running:
            self.scheduler.add_job(
                func=self.refresh_opportunities,
                trigger=IntervalTrigger(minutes=30),
                id='refresh_opportunities',
                replace_existing=True
            )
            self.scheduler.start()
            self.is_running = True
            print("Scheduler started - refreshing every 30 minutes")
    
    def stop(self):
        if self.is_running:
            self.scheduler.shutdown()
            self.is_running = False
    
    def refresh_opportunities(self):
        print(f"Refreshing at {datetime.now()}")
        keywords = ["software intern", "data science intern", "machine learning intern"]
        
        try:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            
            for keyword in keywords:
                jobs = loop.run_until_complete(
                    linkedin_service.fetch_jobs([keyword], limit=10)
                )
                self._save_opportunities(jobs)
            
            loop.close()
        except Exception as e:
            print(f"Error refreshing: {e}")
    
    def _save_opportunities(self, jobs: list):
        db = SessionLocal()
        try:
            for job in jobs:
                existing = db.query(Opportunity).filter(
                    Opportunity.source_id == str(job.get('source_id', ''))
                ).first()
                
                if not existing:
                    opportunity = Opportunity(
                        title=job.get('title', ''),
                        organization=job.get('organization', ''),
                        category=job.get('category', 'internship'),
                        description=job.get('description', ''),
                        skills_required=job.get('skills_required', []),
                        eligibility=job.get('eligibility', ''),
                        deadline=job.get('deadline', ''),
                        duration=job.get('duration', ''),
                        stipend=job.get('stipend', ''),
                        location=job.get('location', ''),
                        remote=job.get('remote', False),
                        tags=job.get('tags', []),
                        apply_url=job.get('apply_url', ''),
                        difficulty=job.get('difficulty', 'intermediate'),
                        status=job.get('status', 'active'),
                        source=job.get('source', 'linkedin'),
                        source_id=str(job.get('source_id', ''))
                    )
                    db.add(opportunity)
            
            db.commit()
        except Exception as e:
            db.rollback()
        finally:
            db.close()
    
    def clean_expired(self):
        db = SessionLocal()
        try:
            db.query(Opportunity).filter(
                Opportunity.deadline < datetime.now().isoformat(),
                Opportunity.status != 'expired'
            ).update({"status": "expired"})
            db.commit()
        except:
            db.rollback()
        finally:
            db.close()

scheduler_service = SchedulerService()