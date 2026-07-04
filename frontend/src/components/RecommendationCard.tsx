import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, Share2, ExternalLink, ChevronDown, 
  CheckCircle, XCircle, TrendingUp, Clock, MapPin,
  Briefcase, GraduationCap, Star, Zap
} from 'lucide-react';
import { Recommendation } from '@/types';
import { cn, getMatchColor, getDaysUntilDeadline, formatRelativeDate } from '@/lib/utils';
import api from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import toast from 'react-hot-toast';

interface Props {
  recommendation: Recommendation;
}

export default function RecommendationCard({ recommendation }: Props) {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState(recommendation.saved);
  const [applied, setApplied] = useState(recommendation.applied);

  const { opportunity, matchScore, aiExplanation } = recommendation;
  const daysLeft = getDaysUntilDeadline(opportunity.deadline);

  const handleSave = async () => {
    try {
      await api.post(`/api/opportunities/${opportunity.id}/save`, {
        user_id: user?.id
      });
      setSaved(!saved);
      toast.success(saved ? 'Removed from saved' : 'Saved successfully');
    } catch (error) {
      toast.error('Failed to save opportunity');
    }
  };

  const handleApply = () => {
    setApplied(true);
    window.open(opportunity.applyUrl, '_blank');
    toast.success('Redirecting to application...');
  };

  return (
    <motion.div
      layout
      className="glass-card overflow-hidden hover:shadow-lg transition-shadow"
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            {opportunity.organizationLogo ? (
              <img src={opportunity.organizationLogo} alt={opportunity.organization} className="w-10 h-10 rounded-lg" />
            ) : (
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-lg flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-white" />
              </div>
            )}
            <div>
              <h3 className="font-semibold text-slate-900">{opportunity.title}</h3>
              <p className="text-sm text-slate-500">{opportunity.organization}</p>
            </div>
          </div>
          <div className="flex items-center space-x-1">
            <button onClick={handleSave} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
              <Heart className={cn("w-4 h-4", saved ? "fill-red-500 text-red-500" : "text-slate-400")} />
            </button>
            <button className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
              <Share2 className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-3">
          <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-md text-xs font-medium capitalize">
            {opportunity.category}
          </span>
          {opportunity.remote && (
            <span className="px-2 py-1 bg-green-50 text-green-700 rounded-md text-xs font-medium">
              Remote
            </span>
          )}
          {opportunity.status === 'new' && (
            <span className="px-2 py-1 bg-purple-50 text-purple-700 rounded-md text-xs font-medium">
              New
            </span>
          )}
          {daysLeft <= 7 && (
            <span className="px-2 py-1 bg-orange-50 text-orange-700 rounded-md text-xs font-medium">
              Closing Soon
            </span>
          )}
        </div>

        {/* Match Score */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-medium text-slate-700">Match Score</span>
            <span className={cn("text-sm font-bold", getMatchColor(matchScore.overall))}>
              {Math.round(matchScore.overall)}%
            </span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${matchScore.overall}%` }}
              transition={{ duration: 1, delay: 0.2 }}
              className={cn(
                "h-2 rounded-full",
                matchScore.overall >= 80 ? "bg-green-500" :
                matchScore.overall >= 60 ? "bg-blue-500" :
                matchScore.overall >= 40 ? "bg-yellow-500" : "bg-red-500"
              )}
            />
          </div>
        </div>

        {/* Quick Info */}
        <div className="flex items-center space-x-4 text-xs text-slate-500 mb-3">
          <div className="flex items-center space-x-1">
            <Clock size={12} />
            <span>{daysLeft} days left</span>
          </div>
          <div className="flex items-center space-x-1">
            <MapPin size={12} />
            <span>{opportunity.location}</span>
          </div>
          {opportunity.stipend && (
            <div className="flex items-center space-x-1">
              <Star size={12} />
              <span>{opportunity.stipend}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleApply}
            disabled={applied}
            className="flex-1 px-4 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-lg text-sm font-medium hover:shadow-lg transition-all disabled:opacity-50"
          >
            {applied ? 'Applied ✓' : 'Apply Now'}
          </button>
          <button
            onClick={() => setExpanded(!expanded)}
            className="px-3 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <ChevronDown className={cn("w-4 h-4 transition-transform", expanded && "rotate-180")} />
          </button>
        </div>

        {/* Expanded Content */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-slate-200 space-y-4">
                {/* AI Explanation */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-700 mb-2 flex items-center space-x-2">
                    <Zap className="w-4 h-4 text-yellow-500" />
                    <span>AI Analysis</span>
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed">{aiExplanation}</p>
                </div>

                {/* Match Breakdown */}
                <div>
                  <h4 className="text-sm font-semibold text-slate-700 mb-2">Match Breakdown</h4>
                  <div className="space-y-2">
                    {Object.entries(matchScore).map(([key, value]) => (
                      key !== 'overall' && (
                        <div key={key}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="capitalize text-slate-600">{key}</span>
                            <span className="font-medium">{Math.round(value)}%</span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-1.5">
                            <div
                              className="bg-indigo-500 h-1.5 rounded-full"
                              style={{ width: `${value}%` }}
                            />
                          </div>
                        </div>
                      )
                    ))}
                  </div>
                </div>

                {/* Matching Skills */}
                {recommendation.matchingSkills.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-green-700 mb-2 flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4" />
                      <span>Matching Skills</span>
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {recommendation.matchingSkills.map((skill, i) => (
                        <span key={i} className="px-2 py-1 bg-green-50 text-green-700 rounded text-xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Missing Skills */}
                {recommendation.missingSkills.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-orange-700 mb-2 flex items-center space-x-2">
                      <XCircle className="w-4 h-4" />
                      <span>Skills to Develop</span>
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {recommendation.missingSkills.map((skill, i) => (
                        <span key={i} className="px-2 py-1 bg-orange-50 text-orange-700 rounded text-xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Preparation Tips */}
                {recommendation.preparationSuggestions.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-2">Preparation Tips</h4>
                    <ul className="space-y-1">
                      {recommendation.preparationSuggestions.map((suggestion, i) => (
                        <li key={i} className="text-xs text-slate-600 flex items-start space-x-2">
                          <TrendingUp className="w-3 h-3 text-indigo-500 mt-0.5" />
                          <span>{suggestion}</span>
                        </li>
                      ))}
                    </ul>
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