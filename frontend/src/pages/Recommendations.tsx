import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Upload, ArrowRight, RefreshCw, Zap, Filter, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import api from '@/lib/api';
import RecommendationCard from '@/components/RecommendationCard';
import SkeletonLoader from '@/components/SkeletonLoader';
import toast from 'react-hot-toast';

export default function Recommendations() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);
  const [userSkills, setUserSkills] = useState<any[]>([]);
  const [fetchingLive, setFetchingLive] = useState(false);
  const [filter, setFilter] = useState('all');
  const [fetchStatus, setFetchStatus] = useState('');

  useEffect(() => {
    if (user) {
      fetchProfileAndRecommendations();
    }
  }, [user]);

  const fetchProfileAndRecommendations = async () => {
    setLoading(true);
    try {
      const profileRes = await api.get(`/api/profile/${user?.id}`);
      
      if (profileRes.data && profileRes.data.skills && profileRes.data.skills.length > 0) {
        setHasProfile(true);
        setUserSkills(profileRes.data.skills);
        
        const userSkillNames = profileRes.data.skills.map((s: any) => 
          typeof s === 'string' ? s.toLowerCase() : s.name?.toLowerCase() || ''
        );
        
        try {
          const recRes = await api.get(`/api/recommendations?user_id=${user?.id}`);
          if (recRes.data && recRes.data.length > 0) {
            setRecommendations(recRes.data);
            setLoading(false);
            return;
          }
        } catch (error) {
          console.log('Using local matching');
        }
        
        // Fallback matching
        try {
          const oppRes = await api.get('/api/opportunities');
          const allOpps = oppRes.data || [];
          
          const matched = allOpps.map((opp: any) => {
            const oppSkills = opp.skillsRequired || opp.skills_required || [];
            const matchingSkills = oppSkills.filter((skill: string) => 
              userSkillNames.some((s: string) => skill.toLowerCase().includes(s) || s.includes(skill.toLowerCase()))
            );
            const missingSkills = oppSkills.filter((skill: string) => 
              !userSkillNames.some((s: string) => skill.toLowerCase().includes(s) || s.includes(skill.toLowerCase()))
            );
            
            const matchPercent = oppSkills.length > 0 
              ? Math.round((matchingSkills.length / oppSkills.length) * 100)
              : Math.floor(Math.random() * 30) + 40;
            
            return {
              id: opp.id || `rec_${Math.random()}`,
              opportunity: opp,
              matchScore: {
                overall: matchPercent,
                skills: matchPercent,
                projects: Math.floor(Math.random() * 30) + 60,
                interests: Math.floor(Math.random() * 30) + 60,
                education: 70,
                experience: Math.floor(Math.random() * 40) + 50
              },
              aiExplanation: matchingSkills.length > 0 
                ? `Your ${matchingSkills.slice(0, 3).join(', ')} skills match this!`
                : 'Apply to grow your skills!',
              matchingSkills: matchingSkills,
              missingSkills: missingSkills,
              preparationSuggestions: missingSkills.slice(0, 3).map(s => `Learn ${s}`),
              saved: false,
              applied: false
            };
          });
          
          matched.sort((a: any, b: any) => b.matchScore.overall - a.matchScore.overall);
          setRecommendations(matched);
        } catch (err) {
          console.log('No opportunities found');
        }
      } else {
        setHasProfile(false);
      }
    } catch (error) {
      console.log('No profile');
      setHasProfile(false);
    } finally {
      setLoading(false);
    }
  };

  const fetchLiveJobs = async () => {
    if (!user) return;
    
    setFetchingLive(true);
    setFetchStatus('Starting LinkedIn search...');
    toast.loading('🔍 Searching LinkedIn for live jobs... This may take 60-90 seconds', { id: 'live-fetch', duration: 10000 });
    
    try {
      // First, trigger the LinkedIn fetch in the background
      setFetchStatus('Fetching from LinkedIn via Apify...');
      
      // Call the admin endpoint to start fetching
      await api.get('/api/admin/fetch-linkedin', { timeout: 120000 });
      
      setFetchStatus('Jobs fetched! Getting personalized matches...');
      toast.loading('✅ Jobs fetched! Matching to your profile...', { id: 'live-fetch', duration: 5000 });
      
      // Now get recommendations with live=true
      const recRes = await api.get(`/api/recommendations?user_id=${user?.id}&live=false`, { timeout: 30000 });
      
      if (recRes.data && recRes.data.length > 0) {
        setRecommendations(recRes.data);
        const linkedinCount = recRes.data.filter((r: any) => r.opportunity?.source === 'linkedin').length;
        toast.success(`✅ Found ${recRes.data.length} matches (${linkedinCount} from LinkedIn)!`, { id: 'live-fetch' });
      } else {
        fetchProfileAndRecommendations();
        toast.success('📋 Showing available opportunities', { id: 'live-fetch' });
      }
    } catch (error: any) {
      console.error('Live fetch error:', error);
      
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        // Timeout is expected - LinkedIn scraping takes time
        setFetchStatus('Still fetching in background...');
        toast.loading('⏳ LinkedIn scraping takes 60-90 seconds. Jobs will appear soon!', { id: 'live-fetch', duration: 5000 });
        
        // Try to get whatever's in the database
        setTimeout(async () => {
          try {
            const recRes = await api.get(`/api/recommendations?user_id=${user?.id}`);
            if (recRes.data && recRes.data.length > 0) {
              setRecommendations(recRes.data);
              toast.success('📋 Jobs loaded!', { id: 'live-fetch' });
            }
          } catch (e) {
            fetchProfileAndRecommendations();
          }
          setFetchingLive(false);
          setFetchStatus('');
        }, 10000);
        return;
      }
      
      fetchProfileAndRecommendations();
      toast.error('Could not fetch live jobs. Showing available matches.', { id: 'live-fetch' });
    } finally {
      if (fetchStatus !== 'Still fetching in background...') {
        setFetchingLive(false);
        setFetchStatus('');
      }
    }
  };

  const filteredRecommendations = filter === 'all' 
    ? recommendations 
    : recommendations.filter(r => r.opportunity?.category === filter);

  const categories = [
    { key: 'all', label: 'All' },
    { key: 'internship', label: '💼 Internships' },
    { key: 'hackathon', label: '🏆 Hackathons' },
];

  if (loading) {
    return <SkeletonLoader type="dashboard" />;
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">AI Recommendations</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            {hasProfile && userSkills.length > 0
              ? `Matched based on your ${userSkills.length} skills: ${userSkills.slice(0, 5).map((s: any) => s.name || s).join(', ')}`
              : 'Upload your resume to get personalized matches'}
          </p>
          {fetchStatus && (
            <p className="text-sm text-indigo-600 mt-1 animate-pulse">{fetchStatus}</p>
          )}
        </div>
        
        {hasProfile && (
          <button
            onClick={fetchLiveJobs}
            disabled={fetchingLive}
            className="btn-primary flex items-center space-x-2"
          >
            {fetchingLive ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                <span>Fetching LinkedIn...</span>
              </>
            ) : (
              <>
                <Zap size={18} />
                <span>📡 Fetch Live LinkedIn Jobs</span>
              </>
            )}
          </button>
        )}
      </div>

      {!hasProfile ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card p-12 text-center"
        >
          <div className="w-20 h-20 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <Upload className="w-10 h-10 text-indigo-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">No Resume Uploaded Yet</h2>
          <p className="text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-6">
            Upload your resume and our AI will extract your skills, then match you with real-time opportunities from LinkedIn!
          </p>
          <button onClick={() => navigate('/profile')} className="btn-primary inline-flex items-center space-x-2 text-lg px-8 py-4">
            <Upload size={20} />
            <span>Upload Resume Now</span>
            <ArrowRight size={20} />
          </button>
        </motion.div>
      ) : (
        <>
          {/* Category Filters */}
          <div className="flex flex-wrap gap-2">
            {categories.map(cat => (
              <button
                key={cat.key}
                onClick={() => setFilter(cat.key)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  filter === cat.key
                    ? 'bg-indigo-600 text-white shadow-lg'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Stats */}
          <div className="flex gap-4 text-sm text-slate-500">
            <span>🎯 {recommendations.length} total matches</span>
            <span>🏆 {recommendations.filter(r => r.opportunity?.category === 'hackathon').length} hackathons</span>
            <span>💼 {recommendations.filter(r => r.opportunity?.category === 'internship').length} internships</span>
            <span>🔗 {recommendations.filter(r => r.opportunity?.source === 'linkedin').length} from LinkedIn</span>
          </div>

          {filteredRecommendations.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Sparkles className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">No matches in this category</h3>
              <p className="text-slate-500 mb-4">Try a different filter or fetch live jobs</p>
              <button onClick={fetchLiveJobs} disabled={fetchingLive} className="btn-secondary inline-flex items-center space-x-2">
                <RefreshCw size={16} className={fetchingLive ? 'animate-spin' : ''} />
                <span>Fetch Live Jobs</span>
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredRecommendations.map((rec: any, index: number) => (
                <motion.div
                  key={rec.id || index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <RecommendationCard recommendation={rec} />
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}