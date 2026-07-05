import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, Share2, ExternalLink, ChevronDown, 
  CheckCircle, XCircle, TrendingUp, Clock, MapPin,
  Briefcase, Star, Zap
} from 'lucide-react';
import { Recommendation } from '@/types';
import { cn, getDaysUntilDeadline } from '@/lib/utils';
import api from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import toast from 'react-hot-toast';

interface Props {
  recommendation: any;
}

export default function RecommendationCard({ recommendation }: Props) {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState(false);

  const { opportunity, matchScore, aiExplanation, matchingSkills, missingSkills } = recommendation;
  const daysLeft = opportunity?.deadline ? getDaysUntilDeadline(opportunity.deadline) : 30;

  const handleSave = async () => {
    try {
      await api.post(`/api/opportunities/${opportunity.id}/save`, {
        user_id: user?.id
      });
      setSaved(!saved);
      toast.success(saved ? 'Removed' : 'Saved!');
    } catch (error) {
      toast.error('Failed to save');
    }
  };

  const handleApply = () => {
    window.open(opportunity?.applyUrl, '_blank');
  };

  const getMatchColor = (score: number) => {
    if (score >= 75) return 'text-green-600 bg-green-50';
    if (score >= 50) return 'text-blue-600 bg-blue-50';
    return 'text-orange-600 bg-orange-50';
  };

  return (
    <motion.div layout className="glass-card overflow-hidden hover:shadow-lg transition-shadow">
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-lg flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-sm">{opportunity?.title}</h3>
              <p className="text-xs text-slate-500">{opportunity?.organization}</p>
            </div>
          </div>
          <button onClick={handleSave} className="p-1.5 hover:bg-slate-100 rounded-lg">
            <Heart className={cn("w-4 h-4", saved ? "fill-red-500 text-red-500" : "text-slate-400")} />
          </button>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1 mb-3">
          <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs capitalize">
            {opportunity?.category}
          </span>
          {opportunity?.remote && (
            <span className="px-2 py-0.5 bg-green-50 text-green-700 rounded text-xs">Remote</span>
          )}
          <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-xs">
            {opportunity?.difficulty}
          </span>
        </div>

        {/* Match Score */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-slate-600">Match Score</span>
            <span className={cn("text-sm font-bold px-2 py-0.5 rounded", getMatchColor(matchScore?.overall || 0))}>
              {Math.round(matchScore?.overall || 0)}%
            </span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-1.5">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${matchScore?.overall || 0}%` }}
              transition={{ duration: 0.8 }}
              className={cn(
                "h-1.5 rounded-full",
                (matchScore?.overall || 0) >= 75 ? "bg-green-500" :
                (matchScore?.overall || 0) >= 50 ? "bg-blue-500" : "bg-orange-500"
              )}
            />
          </div>
        </div>

        {/* Quick Info */}
        <div className="flex items-center space-x-3 text-xs text-slate-500 mb-3">
          <span className="flex items-center space-x-1">
            <Clock size={10} /> <span>{daysLeft}d left</span>
          </span>
          <span className="flex items-center space-x-1">
            <MapPin size={10} /> <span>{opportunity?.location}</span>
          </span>
          {opportunity?.stipend && (
            <span className="flex items-center space-x-1">
              <Star size={10} /> <span>{opportunity?.stipend}</span>
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleApply}
            className="flex-1 px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700 transition-colors"
          >
            Apply Now
          </button>
          <button
            onClick={() => setExpanded(!expanded)}
            className="px-2 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <ChevronDown className={cn("w-4 h-4 transition-transform", expanded && "rotate-180")} />
          </button>
        </div>

        {/* Expanded Details */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                {/* AI Explanation */}
                <p className="text-xs text-slate-600">{aiExplanation}</p>

                {/* Matching Skills */}
                {matchingSkills?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-green-700 mb-1 flex items-center space-x-1">
                      <CheckCircle size={12} /> <span>Matching Skills</span>
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {matchingSkills.map((skill: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 bg-green-50 text-green-700 rounded text-xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Missing Skills */}
                {missingSkills?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-orange-700 mb-1 flex items-center space-x-1">
                      <XCircle size={12} /> <span>Skills to Learn</span>
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {missingSkills.map((skill: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 bg-orange-50 text-orange-700 rounded text-xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}