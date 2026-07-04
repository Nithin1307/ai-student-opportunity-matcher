import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, Clock, MapPin, Star, ExternalLink, Heart, Share2,
  CheckCircle, XCircle, TrendingUp, Zap, Briefcase, GraduationCap
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import api from '@/lib/api';
import { Opportunity, Recommendation, MatchScore } from '@/types';
import { cn, getDaysUntilDeadline, formatDate, getStatusBadge } from '@/lib/utils';
import SkeletonLoader from '@/components/SkeletonLoader';
import toast from 'react-hot-toast';

export default function OpportunityDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchOpportunity();
  }, [id]);

  const fetchOpportunity = async () => {
    try {
      const { data } = await api.get(`/api/opportunities/${id}`);
      setOpportunity(data);
      
      // Also fetch recommendation data if available
      try {
        const recData = await api.get(`/api/recommendations?user_id=${user?.id}`);
        const matching = recData.data.find((r: any) => r.opportunity.id === id);
        if (matching) {
          setRecommendation(matching);
          setSaved(matching.saved);
        }
      } catch {}
    } catch (error) {
      console.error('Error fetching opportunity:', error);
      toast.error('Failed to load opportunity');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      await api.post(`/api/opportunities/${id}/save`, { user_id: user?.id });
      setSaved(!saved);
      toast.success(saved ? 'Removed from saved' : 'Saved successfully');
    } catch (error) {
      toast.error('Failed to save');
    }
  };

  if (loading) return <SkeletonLoader type="page" />;
  if (!opportunity) return <div className="text-center py-20">Opportunity not found</div>;

  const daysLeft = getDaysUntilDeadline(opportunity.deadline);
  const statusBadge = getStatusBadge(opportunity.status);
  const matchScore = recommendation?.matchScore;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto space-y-6">
      {/* Back Button */}
      <button onClick={() => navigate(-1)} className="flex items-center space-x-2 text-slate-600 hover:text-slate-900 transition-colors">
        <ArrowLeft size={20} />
        <span>Back</span>
      </button>

      {/* Main Card */}
      <div className="glass-card p-6 md:p-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-start space-x-4">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <Briefcase className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">{opportunity.title}</h1>
              <p className="text-lg text-slate-600">{opportunity.organization}</p>
            </div>
          </div>
          <span className={cn("px-3 py-1 rounded-full text-sm font-medium", statusBadge.color)}>
            {statusBadge.label}
          </span>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-6">
          <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium capitalize">
            {opportunity.category}
          </span>
          {opportunity.remote && (
            <span className="px-3 py-1 bg-green-50 text-green-700 rounded-lg text-sm font-medium">Remote</span>
          )}
          <span className="px-3 py-1 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium capitalize">
            {opportunity.difficulty}
          </span>
          {opportunity.tags?.map((tag, i) => (
            <span key={i} className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-sm">{tag}</span>
          ))}
        </div>

        {/* Quick Info */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="flex items-center space-x-2 text-sm text-slate-600">
            <Clock size={16} />
            <span>{daysLeft} days left</span>
          </div>
          <div className="flex items-center space-x-2 text-sm text-slate-600">
            <MapPin size={16} />
            <span>{opportunity.location}</span>
          </div>
          {opportunity.stipend && (
            <div className="flex items-center space-x-2 text-sm text-slate-600">
              <Star size={16} />
              <span>{opportunity.stipend}</span>
            </div>
          )}
          <div className="flex items-center space-x-2 text-sm text-slate-600">
            <GraduationCap size={16} />
            <span>{opportunity.duration}</span>
          </div>
        </div>

        {/* Match Score (if available) */}
        {matchScore && (
          <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-slate-900">AI Match Score</h3>
              <span className="text-2xl font-bold text-indigo-600">{Math.round(matchScore.overall)}%</span>
            </div>
            <div className="w-full bg-white rounded-full h-2 mb-3">
              <div className="bg-gradient-to-r from-indigo-600 to-blue-600 h-2 rounded-full" style={{ width: `${matchScore.overall}%` }} />
            </div>
            <div className="grid grid-cols-5 gap-2">
              {Object.entries(matchScore).map(([key, value]) => (
                key !== 'overall' && (
                  <div key={key} className="text-center">
                    <div className="text-xs font-medium capitalize text-slate-500">{key}</div>
                    <div className="text-sm font-bold text-slate-700">{Math.round(value)}%</div>
                  </div>
                )
              ))}
            </div>
          </div>
        )}

        {/* Description */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-3">Description</h3>
          <p className="text-slate-600 leading-relaxed">{opportunity.description}</p>
        </div>

        {/* Eligibility */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-3">Eligibility</h3>
          <p className="text-slate-600">{opportunity.eligibility}</p>
        </div>

        {/* Required Skills */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-3">Required Skills</h3>
          <div className="flex flex-wrap gap-2">
            {opportunity.skillsRequired?.map((skill, i) => (
              <span key={i} className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-medium">
                {skill}
              </span>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <a href={opportunity.applyUrl} target="_blank" rel="noopener noreferrer" 
            className="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium text-center hover:bg-indigo-700 transition-colors flex items-center justify-center space-x-2">
            <ExternalLink size={18} />
            <span>Apply Now</span>
          </a>
          <button onClick={handleSave}
            className={cn("px-6 py-3 rounded-xl font-medium border transition-colors flex items-center justify-center space-x-2",
              saved ? "bg-red-50 text-red-600 border-red-200" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50")}>
            <Heart className={cn("w-5 h-5", saved && "fill-red-500")} />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
          <button className="px-6 py-3 bg-white text-slate-700 rounded-xl font-medium border border-slate-200 hover:bg-slate-50 flex items-center justify-center space-x-2">
            <Share2 size={18} />
            <span>Share</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}