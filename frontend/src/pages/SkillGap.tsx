import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, Target, BookOpen, Clock, Zap, Search, ChevronRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import api from '@/lib/api';
import toast from 'react-hot-toast';

interface Opportunity {
  id: string;
  title: string;
  organization: string;
  category: string;
  skillsRequired: string[];
}

interface SkillGapResult {
  opportunity_title: string;
  organization: string;
  currentMatchScore: number;
  matchingSkills: string[];
  missingSkills: Array<{
    skill: string;
    importance: string;
    currentLevel: string;
    requiredLevel: string;
  }>;
  recommendedCourses: Array<{
    title: string;
    platform: string;
    url: string;
    duration: string;
    difficulty: string;
    rating: number;
    price: string;
  }>;
  suggestedProjects: Array<{
    title: string;
    description: string;
    technologies: string[];
    difficulty: string;
    estimatedTime: string;
    learningOutcomes: string[];
  }>;
  roadmap: Array<{
    step: number;
    title: string;
    description: string;
    duration: string;
    resources: string[];
    milestone: string;
  }>;
  estimatedLearningTime: string;
}

export default function SkillGap() {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [selectedOpp, setSelectedOpp] = useState<string>('');
  const [analysis, setAnalysis] = useState<SkillGapResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (user) {
      fetchOpportunities();
    }
  }, [user]);

  const fetchOpportunities = async () => {
    try {
      const { data } = await api.get('/api/opportunities');
      const filtered = (data || []).filter((opp: any) => 
        opp.category === 'internship' || opp.category === 'hackathon'
      );
      setOpportunities(filtered);
    } catch (error) {
      console.error('Error fetching opportunities:', error);
    }
  };

  const analyzeSkillGap = async (oppId: string) => {
    if (!oppId) return;
    
    setLoading(true);
    setSelectedOpp(oppId);
    
    try {
      const { data } = await api.get(
        `/api/recommendations/skill-gap/${oppId}?user_id=${user?.id}`
      );
      setAnalysis(data);
      toast.success('Skill gap analysis complete!');
    } catch (error) {
      toast.error('Failed to analyze skill gap');
    } finally {
      setLoading(false);
    }
  };

  const filteredOpps = opportunities.filter(opp => 
    opp.title.toLowerCase().includes(search.toLowerCase()) ||
    opp.organization.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Skill Gap Analyzer</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">
          Select an opportunity to see what skills you need to develop
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left - Opportunity List */}
        <div className="lg:col-span-1">
          <div className="glass-card p-4">
            <h2 className="text-lg font-semibold mb-3">Select Opportunity</h2>
            
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm"
              />
            </div>

            <div className="space-y-1 max-h-96 overflow-y-auto">
              {filteredOpps.map((opp) => (
                <button
                  key={opp.id}
                  onClick={() => analyzeSkillGap(opp.id)}
                  className={`w-full text-left p-3 rounded-lg transition-all ${
                    selectedOpp === opp.id
                      ? 'bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-700'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800 border border-transparent'
                  }`}
                >
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {opp.title}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{opp.organization}</p>
                  <span className={`text-xs px-2 py-0.5 rounded mt-1 inline-block ${
                    opp.category === 'hackathon' 
                      ? 'bg-purple-100 text-purple-700' 
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    {opp.category}
                  </span>
                </button>
              ))}
              
              {filteredOpps.length === 0 && (
                <p className="text-sm text-slate-500 text-center py-4">
                  No opportunities found
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right - Analysis */}
        <div className="lg:col-span-2">
          {loading ? (
            <div className="glass-card p-12 text-center">
              <div className="animate-spin w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full mx-auto mb-4" />
              <p className="text-slate-600">Analyzing skill gap...</p>
            </div>
          ) : analysis ? (
            <div className="space-y-4">
              {/* Match Score */}
              <div className="glass-card p-6">
                <h3 className="font-semibold text-lg text-slate-900 dark:text-white mb-4">
                  {analysis.opportunity_title}
                </h3>
                <p className="text-sm text-slate-500 mb-3">{analysis.organization}</p>
                
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Current Match</span>
                  <span className="text-2xl font-bold text-indigo-600">{analysis.currentMatchScore}%</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5">
                  <div
                    className="bg-gradient-to-r from-indigo-600 to-blue-600 h-2.5 rounded-full transition-all"
                    style={{ width: `${analysis.currentMatchScore}%` }}
                  />
                </div>
              </div>

              {/* Matching Skills */}
              {analysis.matchingSkills.length > 0 && (
                <div className="glass-card p-6">
                  <h3 className="font-semibold mb-3 flex items-center space-x-2 text-green-700">
                    <Target size={18} />
                    <span>Matching Skills</span>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {analysis.matchingSkills.map((skill, i) => (
                      <span key={i} className="px-3 py-1.5 bg-green-50 dark:bg-green-900/30 text-green-700 rounded-lg text-sm font-medium">
                        ✅ {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Missing Skills */}
              {analysis.missingSkills.length > 0 && (
                <div className="glass-card p-6">
                  <h3 className="font-semibold mb-3 flex items-center space-x-2 text-orange-700">
                    <BookOpen size={18} />
                    <span>Skills to Learn</span>
                  </h3>
                  <div className="space-y-2">
                    {analysis.missingSkills.map((skill, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                        <div>
                          <span className="font-medium text-slate-900 dark:text-white">{skill.skill}</span>
                          <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                            skill.importance === 'critical' 
                              ? 'bg-red-100 text-red-700' 
                              : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {skill.importance}
                          </span>
                        </div>
                        <span className="text-sm text-slate-500">
                          {skill.currentLevel} → {skill.requiredLevel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommended Courses */}
              {analysis.recommendedCourses.length > 0 && (
                <div className="glass-card p-6">
                  <h3 className="font-semibold mb-3">📚 Recommended Courses</h3>
                  <div className="space-y-2">
                    {analysis.recommendedCourses.slice(0, 3).map((course, i) => (
                      <a
                        key={i}
                        href={course.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
                      >
                        <p className="font-medium text-slate-900 dark:text-white">{course.title}</p>
                        <p className="text-xs text-slate-500">{course.platform} • {course.duration} • ⭐ {course.rating}</p>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Learning Roadmap */}
              {analysis.roadmap.length > 0 && (
                <div className="glass-card p-6">
                  <h3 className="font-semibold mb-4 flex items-center space-x-2">
                    <Clock size={18} className="text-purple-600" />
                    <span>Learning Roadmap</span>
                    <span className="text-sm font-normal text-slate-500">({analysis.estimatedLearningTime})</span>
                  </h3>
                  <div className="space-y-4">
                    {analysis.roadmap.map((step, i) => (
                      <div key={i} className="flex items-start space-x-3">
                        <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-bold text-purple-600">{step.step}</span>
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-slate-900 dark:text-white">{step.title}</h4>
                          <p className="text-sm text-slate-600 dark:text-slate-400">{step.description}</p>
                          <p className="text-xs text-slate-500 mt-1">⏱ {step.duration}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="glass-card p-12 text-center">
              <Target className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                Select an Opportunity
              </h3>
              <p className="text-sm text-slate-500">
                Choose an internship or hackathon from the list to analyze your skill gap
              </p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}