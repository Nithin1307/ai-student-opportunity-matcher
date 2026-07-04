import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Filter, Grid, List, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '@/lib/api';
import { Opportunity } from '@/types';
import { cn, formatRelativeDate, getDaysUntilDeadline, getStatusBadge } from '@/lib/utils';
import SkeletonLoader from '@/components/SkeletonLoader';

const categories = [
  'internship', 'research', 'scholarship', 'hackathon', 'fellowship', 'competition'
];

export default function Opportunities() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    fetchOpportunities();
  }, [selectedCategory, remoteOnly]);

  const fetchOpportunities = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory) params.append('category', selectedCategory);
      if (remoteOnly) params.append('remote', 'true');
      if (search) params.append('search', search);

      const { data } = await api.get(`/api/opportunities?${params.toString()}`);
      setOpportunities(data);
    } catch (error) {
      console.error('Error fetching opportunities:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOpportunities();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Opportunities</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">
          Browse all available opportunities
        </p>
      </div>

      {/* Search and Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <form onSubmit={handleSearch} className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search opportunities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm"
            />
          </form>

          {/* View Toggle */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setViewMode('grid')}
              className={cn(
                "p-2 rounded-lg transition-colors",
                viewMode === 'grid' ? 'bg-indigo-100 text-indigo-600' : 'hover:bg-slate-100'
              )}
            >
              <Grid size={18} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                "p-2 rounded-lg transition-colors",
                viewMode === 'list' ? 'bg-indigo-100 text-indigo-600' : 'hover:bg-slate-100'
              )}
            >
              <List size={18} />
            </button>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 mt-4">
          <button
            onClick={() => setSelectedCategory('')}
            className={cn(
              "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
              !selectedCategory ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            )}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-all",
                selectedCategory === cat ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {cat}
            </button>
          ))}
          
          {/* Remote Toggle */}
          <button
            onClick={() => setRemoteOnly(!remoteOnly)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-sm font-medium transition-all ml-auto",
              remoteOnly ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            )}
          >
            🌍 Remote Only
          </button>
        </div>
      </div>

      {/* Opportunities Grid/List */}
      {loading ? (
        <div className={viewMode === 'grid' ? 'grid md:grid-cols-2 xl:grid-cols-3 gap-4' : 'space-y-4'}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <SkeletonLoader key={i} type="card" />
          ))}
        </div>
      ) : (
        <div className={viewMode === 'grid' ? 'grid md:grid-cols-2 xl:grid-cols-3 gap-4' : 'space-y-4'}>
          {opportunities.map((opp) => (
            <Link
              key={opp.id}
              to={`/opportunities/${opp.id}`}
              className="glass-card p-4 card-hover block"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-slate-900">{opp.title}</h3>
                  <p className="text-sm text-slate-500">{opp.organization}</p>
                </div>
                <span className={cn("px-2 py-1 rounded-md text-xs font-medium", getStatusBadge(opp.status).color)}>
                  {getStatusBadge(opp.status).label}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 mb-3">
                <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs capitalize">
                  {opp.category}
                </span>
                {opp.remote && (
                  <span className="px-2 py-1 bg-green-50 text-green-700 rounded text-xs">
                    Remote
                  </span>
                )}
                <span className="px-2 py-1 bg-purple-50 text-purple-700 rounded text-xs">
                  {opp.difficulty}
                </span>
              </div>

              <p className="text-sm text-slate-600 mb-3 line-clamp-2">{opp.description}</p>

              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>⏰ {getDaysUntilDeadline(opp.deadline)} days left</span>
                <span>📍 {opp.location}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </motion.div>
  );
}