import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Upload, ArrowRight, RefreshCw, Zap, Filter } from 'lucide-react';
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
  const [userSkills, setUserSkills] = useState<string[]>([]);
  const [fetchingLive, setFetchingLive] = useState(false);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (user) {
      fetchRecommendations();
    }
  }, [user]);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const profileRes = await api.get(`/api/profile/${user?.id}`);
      const profile = profileRes.data;
      
      if (profile && profile.skills && profile.skills.length > 0) {
        setHasProfile(true);
        
        const skills = profile.skills.map((s: any) => 
          typeof s === 'string' ? s : s.name || ''
        ).filter(Boolean);
        setUserSkills(skills);
        
        // Get recommendations matched to skills
        const recRes = await api.get(`/api/recommendations?user_id=${user?.id}&limit=30`);
        
        if (recRes.data && recRes.data.length > 0) {
          setRecommendations(recRes.data);
        } else {
          setRecommendations([]);
        }
      } else {
        setHasProfile(false);
      }
    } catch (error) {
      console.error('Error:', error);
      setHasProfile(false);
    } finally {
      setLoading(false);
    }
  };

  const fetchLiveLinkedInJobs = async () => {
    if (!user || userSkills.length === 0) {
      toast.error('Upload resume first to extract skills');
      return;
    }
    
    setFetchingLive(true);
    toast.loading(`🔍 Searching LinkedIn for: ${userSkills.slice(0, 5).join(', ')}...`, { id: 'live-fetch' });
    
    try {
      // Call backend to search LinkedIn with student's skills
      const response = await api.get(`/api/admin/fetch-for-student?user_id=${user?.id}`, {
        timeout: 60000
      });
      
      console.log('LinkedIn fetch response:', response.data);
      
      if (response.data && response.data.total > 0) {
        toast.success(`✅ Found ${response.data.total} LinkedIn jobs for your skills!`, { id: 'live-fetch' });
        
        // Refresh recommendations with new LinkedIn jobs
        setTimeout(async () => {
          await fetchRecommendations();
        }, 1000);
      } else {
        toast.error('No jobs found. Try different skills.', { id: 'live-fetch' });
      }
    } catch (error: any) {
      console.error('Live fetch error:', error);
      
      if (error.code === 'ECONNABORTED') {
        toast.error('Request timed out. Please try again.', { id: 'live-fetch' });
      } else {
        toast.error('Failed to fetch live jobs', { id: 'live-fetch' });
      }
    } finally {
      setFetchingLive(false);
    }
  };

  const filteredRecs = filter === 'all' 
    ? recommendations 
    : recommendations.filter(r => r.opportunity?.category === filter);

  if (loading) {
    return <SkeletonLoader type="dashboard" />;
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Your Matches
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            {hasProfile && userSkills.length > 0
              ? `Based on your skills: ${userSkills.join(', ')}`
              : 'Upload your resume to get personalized matches'}
          </p>
        </div>
        
        {hasProfile && (
          <button
            onClick={fetchLiveLinkedInJobs}
            disabled={fetchingLive}
            className="btn-primary flex items-center space-x-2 whitespace-nowrap"
          >
            {fetchingLive ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                <span>Searching LinkedIn...</span>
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

      {/* No Profile State */}
      {!hasProfile ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card p-12 text-center"
        >
          <div className="w-20 h-20 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <Upload className="w-10 h-10 text-indigo-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
            No Resume Uploaded Yet
          </h2>
          <p className="text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-6">
            Upload your resume and our AI will extract your skills, then find matching internships and hackathons on LinkedIn!
          </p>
          <button 
            onClick={() => navigate('/profile')} 
            className="btn-primary inline-flex items-center space-x-2 text-lg px-8 py-4"
          >
            <Upload size={20} />
            <span>Upload Resume Now</span>
            <ArrowRight size={20} />
          </button>
        </motion.div>
      ) : (
        <>
          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                filter === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              All ({recommendations.length})
            </button>
            <button
              onClick={() => setFilter('internship')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                filter === 'internship'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              💼 Internships ({recommendations.filter(r => r.opportunity?.category === 'internship').length})
            </button>
            <button
              onClick={() => setFilter('hackathon')}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                filter === 'hackathon'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              🏆 Hackathons ({recommendations.filter(r => r.opportunity?.category === 'hackathon').length})
            </button>
          </div>

          {/* Results */}
          {filteredRecs.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card p-12 text-center"
            >
              <Sparkles className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                No matches found
              </h3>
              <p className="text-slate-500 mb-4">
                Click "Fetch Live LinkedIn Jobs" to search for opportunities matching your skills
              </p>
              <button
                onClick={fetchLiveLinkedInJobs}
                disabled={fetchingLive}
                className="btn-primary inline-flex items-center space-x-2"
              >
                {fetchingLive ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <Zap size={16} />
                    <span>📡 Fetch Live LinkedIn Jobs</span>
                  </>
                )}
              </button>
            </motion.div>
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredRecs.map((rec: any, index: number) => (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <RecommendationCard recommendation={rec} />
                </motion.div>
              ))}
            </div>
          )}

          {/* Bottom Fetch Button */}
          <div className="text-center py-4">
            <p className="text-sm text-slate-500 mb-2">
              Don't see relevant opportunities?
            </p>
            <button
              onClick={fetchLiveLinkedInJobs}
              disabled={fetchingLive}
              className="btn-secondary inline-flex items-center space-x-2"
            >
              {fetchingLive ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  <span>Searching LinkedIn for your skills...</span>
                </>
              ) : (
                <>
                  <Zap size={16} />
                  <span>📡 Fetch Live LinkedIn Jobs for Your Skills</span>
                </>
              )}
            </button>
          </div>
        </>
      )}
    </motion.div>
  );
}