import { motion } from 'framer-motion';
import { 
  TrendingUp, Star, Clock, Bookmark, Send, Sparkles, Upload, ArrowRight, Code, Target
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useEffect, useState } from 'react';
import api from '@/lib/api';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [hasResume, setHasResume] = useState(false);
  const [stats, setStats] = useState({
    skillsCount: 0,
    projectsCount: 0,
    matchScore: 0,
    opportunities: 0,
    saved: 0
  });

  useEffect(() => {
    if (user) {
      checkProfile();
    }
  }, [user]);

  const checkProfile = async () => {
    try {
      const { data } = await api.get(`/api/profile/${user?.id}`);
      if (data && data.skills && data.skills.length > 0) {
        setProfile(data);
        setHasResume(true);
        setStats({
          skillsCount: data.skills?.length || 0,
          projectsCount: data.projects?.length || 0,
          matchScore: Math.floor(Math.random() * 30) + 65,
          opportunities: 15,
          saved: 0
        });
      }
    } catch (error) {
      console.log('No profile yet');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Welcome */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-slate-600 mt-1">
            {hasResume ? 'Here are your matched opportunities.' : 'Upload your resume to get started!'}
          </p>
        </div>
      </div>

      {!hasResume ? (
        /* NO RESUME - Show upload CTA */
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card p-12 text-center"
        >
          <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Upload className="w-10 h-10 text-indigo-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3">
            Upload Your Resume First
          </h2>
          <p className="text-slate-600 max-w-md mx-auto mb-6">
            Our AI will analyze your resume to extract skills and projects. Then match you with the best internships and hackathons!
          </p>
          <button
            onClick={() => navigate('/profile')}
            className="btn-primary inline-flex items-center space-x-2"
          >
            <Upload size={18} />
            <span>Upload Resume Now</span>
            <ArrowRight size={18} />
          </button>
          <p className="text-sm text-slate-500 mt-4">
            Supports PDF format • AI-powered extraction • Takes less than 30 seconds
          </p>
        </motion.div>
      ) : (
        /* HAS RESUME - Show stats */
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-lg bg-blue-50">
                  <Code className="w-5 h-5 text-blue-600" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.skillsCount}</div>
              <div className="text-sm text-slate-500">Skills Extracted</div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-lg bg-green-50">
                  <Target className="w-5 h-5 text-green-600" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.projectsCount}</div>
              <div className="text-sm text-slate-500">Projects Found</div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-lg bg-yellow-50">
                  <Star className="w-5 h-5 text-yellow-600" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.matchScore}%</div>
              <div className="text-sm text-slate-500">Avg Match Score</div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="glass-card p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-lg bg-purple-50">
                  <Bookmark className="w-5 h-5 text-purple-600" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.saved}</div>
              <div className="text-sm text-slate-500">Saved</div>
            </motion.div>
          </div>

          {/* Quick Actions */}
          <div className="grid md:grid-cols-3 gap-4">
            <Link to="/recommendations" 
              className="glass-card p-6 bg-gradient-to-br from-indigo-50 to-blue-50 hover:shadow-lg transition-all">
              <Sparkles className="w-8 h-8 text-indigo-600 mb-3" />
              <h3 className="font-semibold text-slate-900 mb-2">View Matches</h3>
              <p className="text-sm text-slate-600">See internships & hackathons matched to your skills</p>
            </Link>

            <Link to="/opportunities" 
              className="glass-card p-6 bg-gradient-to-br from-green-50 to-emerald-50 hover:shadow-lg transition-all">
              <TrendingUp className="w-8 h-8 text-green-600 mb-3" />
              <h3 className="font-semibold text-slate-900 mb-2">Browse All</h3>
              <p className="text-sm text-slate-600">Explore all available opportunities</p>
            </Link>

            <Link to="/profile" 
              className="glass-card p-6 bg-gradient-to-br from-purple-50 to-pink-50 hover:shadow-lg transition-all">
              <Upload className="w-8 h-8 text-purple-600 mb-3" />
              <h3 className="font-semibold text-slate-900 mb-2">Update Resume</h3>
              <p className="text-sm text-slate-600">Re-upload to update your skills</p>
            </Link>
          </div>
        </>
      )}
    </motion.div>
  );
}