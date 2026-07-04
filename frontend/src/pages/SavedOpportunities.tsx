import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Heart, Clock, MapPin, Bookmark, Trash2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import api from '@/lib/api';
import { Opportunity } from '@/types';
import { cn, getDaysUntilDeadline, getStatusBadge } from '@/lib/utils';
import SkeletonLoader from '@/components/SkeletonLoader';
import toast from 'react-hot-toast';

export default function SavedOpportunities() {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchSavedOpportunities();
  }, [user]);

  const fetchSavedOpportunities = async () => {
    try {
      const { data } = await api.get(`/api/opportunities/saved/list?user_id=${user?.id}`);
      setOpportunities(data);
    } catch (error) {
      console.error('Error fetching saved opportunities:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (opportunityId: string) => {
    try {
      await api.post(`/api/opportunities/${opportunityId}/save`, { user_id: user?.id });
      setOpportunities(opps => opps.filter(o => o.id !== opportunityId));
      toast.success('Removed from saved');
    } catch (error) {
      toast.error('Failed to remove');
    }
  };

  if (loading) return <SkeletonLoader type="dashboard" />;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Saved Opportunities</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">Your bookmarked opportunities</p>
      </div>

      {opportunities.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Bookmark className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No saved opportunities</h3>
          <p className="text-sm text-slate-500 mb-4">Start exploring and save opportunities that interest you</p>
          <Link to="/opportunities" className="btn-primary inline-flex items-center space-x-2">
            <span>Browse Opportunities</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {opportunities.map((opp) => {
            const statusBadge = getStatusBadge(opp.status);
            return (
              <motion.div key={opp.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                className="glass-card p-4 md:p-6 hover:shadow-lg transition-all">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className={cn("px-2 py-1 rounded-md text-xs font-medium", statusBadge.color)}>
                        {statusBadge.label}
                      </span>
                      <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-md text-xs font-medium capitalize">
                        {opp.category}
                      </span>
                      {opp.remote && (
                        <span className="px-2 py-1 bg-green-50 text-green-700 rounded-md text-xs font-medium">Remote</span>
                      )}
                    </div>
                    <Link to={`/opportunities/${opp.id}`} className="text-lg font-semibold text-slate-900 hover:text-indigo-600 transition-colors">
                      {opp.title}
                    </Link>
                    <p className="text-sm text-slate-500">{opp.organization}</p>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-slate-500">
                      <span className="flex items-center space-x-1"><Clock size={12} /><span>{getDaysUntilDeadline(opp.deadline)} days left</span></span>
                      <span className="flex items-center space-x-1"><MapPin size={12} /><span>{opp.location}</span></span>
                    </div>
                  </div>
                  <button onClick={() => handleRemove(opp.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                    <Trash2 size={18} />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}