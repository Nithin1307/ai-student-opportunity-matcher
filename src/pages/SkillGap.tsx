import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Target, BookOpen, Clock, Search, ExternalLink, 
  TrendingUp, Award, Zap, Star, ArrowRight, BarChart3,
  Lightbulb, Rocket, CheckCircle, AlertCircle, ChevronRight,
  Code, Briefcase
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import api from '@/lib/api';
import toast from 'react-hot-toast';

interface SkillOpportunity {
  skill: string;
  count: number;
  opportunities: Array<{
    id: string;
    title: string;
    organization: string;
    category: string;
  }>;
  requiredBy: string[];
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
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [selectedOpp, setSelectedOpp] = useState<string>('');
  const [analysis, setAnalysis] = useState<SkillGapResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'analyze' | 'discover'>('discover');
  const [skillOpportunities, setSkillOpportunities] = useState<SkillOpportunity[]>([]);
  const [userSkills, setUserSkills] = useState<string[]>([]);
  const [selectedLearnSkill, setSelectedLearnSkill] = useState<string>('');

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      // Get student's profile with extracted skills
      const profileRes = await api.get(`/api/profile/${user?.id}`);
      const profile = profileRes.data;
      
      let currentSkills: string[] = [];
      
      if (profile?.skills && profile.skills.length > 0) {
        currentSkills = profile.skills.map((s: any) => 
          typeof s === 'string' ? s.toLowerCase().trim() : (s.name || '').toLowerCase().trim()
        ).filter(Boolean);
        setUserSkills(currentSkills);
      }

      // Get ALL opportunities (internships + hackathons)
      const oppRes = await api.get('/api/opportunities');
      const allOpps = (oppRes.data || []).filter((opp: any) => 
        opp.category === 'internship' || opp.category === 'hackathon'
      );
      setOpportunities(allOpps);

      // Calculate which skills the student is MISSING
      if (allOpps.length > 0) {
        calculateMissingSkills(allOpps, currentSkills);
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const calculateMissingSkills = (opps: any[], currentSkills: string[]) => {
    const skillMap: Record<string, { count: number; opportunities: any[]; requiredBy: string[] }> = {};

    opps.forEach(opp => {
      const requiredSkills = opp.skillsRequired || opp.skills_required || [];
      
      requiredSkills.forEach((skill: string) => {
        const skillLower = skill.toLowerCase().trim();
        if (!skillLower) return;
        
        // Check if student ALREADY has this skill
        const hasSkill = currentSkills.some(s => 
          skillLower.includes(s) || s.includes(skillLower) || skillLower === s
        );
        
        // ONLY add if student DOESN'T have this skill
        if (!hasSkill) {
          if (!skillMap[skill]) {
            skillMap[skill] = { count: 0, opportunities: [], requiredBy: [] };
          }
          skillMap[skill].count++;
          skillMap[skill].requiredBy.push(opp.organization);
          
          if (skillMap[skill].opportunities.length < 5) {
            skillMap[skill].opportunities.push({
              id: opp.id,
              title: opp.title,
              organization: opp.organization,
              category: opp.category
            });
          }
        }
      });
    });

    // Convert to array and sort by count (most demanded skills first)
    const skillOpps: SkillOpportunity[] = Object.entries(skillMap)
      .map(([skill, data]) => ({
        skill,
        count: data.count,
        opportunities: data.opportunities,
        requiredBy: [...new Set(data.requiredBy)]
      }))
      .sort((a, b) => b.count - a.count);

    setSkillOpportunities(skillOpps);
    
    console.log('Current skills:', currentSkills);
    console.log('Missing skills to learn:', skillOpps.map(s => `${s.skill} (${s.count} opportunities)`));
  };

  const analyzeSkillGap = async (oppId: string) => {
    if (!oppId) return;
    
    setLoading(true);
    setSelectedOpp(oppId);
    setActiveTab('analyze');
    
    try {
      const { data } = await api.get(
        `/api/recommendations/skill-gap/${oppId}?user_id=${user?.id}`
      );
      setAnalysis(data);
      toast.success('Skill gap analyzed!');
    } catch (error) {
      toast.error('Failed to analyze');
    } finally {
      setLoading(false);
    }
  };

  const filteredOpps = opportunities.filter(opp => 
    opp.title?.toLowerCase().includes(search.toLowerCase()) ||
    opp.organization?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Skill Gap Analyzer</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1">
          Discover which skills to learn to unlock more opportunities
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
        <button
          onClick={() => setActiveTab('discover')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'discover'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Lightbulb className="w-4 h-4 inline mr-1" />
          Discover Skills to Learn
        </button>
        <button
          onClick={() => setActiveTab('analyze')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'analyze'
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Target className="w-4 h-4 inline mr-1" />
          Analyze Specific Opportunity
        </button>
      </div>

      {activeTab === 'discover' ? (
        /* DISCOVER TAB - Skills that unlock opportunities */
        <div className="space-y-6">
          {/* Your Current Skills */}
          {userSkills.length > 0 && (
            <div className="glass-card p-6">
              <h2 className="text-lg font-semibold mb-3 flex items-center space-x-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span>Your Current Skills</span>
                <span className="text-sm font-normal text-slate-500">({userSkills.length} skills from resume)</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                {userSkills.map((skill, i) => (
                  <span key={i} className="px-3 py-1.5 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg text-sm font-medium capitalize">
                    {skill}
                  </span>
                ))}
              </div>
              {userSkills.length === 0 && (
                <p className="text-sm text-slate-500">Upload your resume to extract skills</p>
              )}
            </div>
          )}

          {/* Most Valuable Skills to Learn */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center space-x-2">
              <Rocket className="w-5 h-5 text-orange-600" />
              <span>Skills You Should Learn</span>
              <span className="text-sm font-normal text-slate-500">
                (Based on {opportunities.length} available opportunities)
              </span>
            </h2>

            {skillOpportunities.length === 0 ? (
              <div className="text-center py-8">
                {userSkills.length === 0 ? (
                  <>
                    <AlertCircle className="w-12 h-12 text-orange-400 mx-auto mb-3" />
                    <p className="text-slate-600 font-medium">No skills extracted yet</p>
                    <p className="text-sm text-slate-500 mt-1">
                      Upload your resume first so we can analyze what skills you need to learn
                    </p>
                  </>
                ) : (
                  <>
                    <Star className="w-12 h-12 text-green-400 mx-auto mb-3" />
                    <p className="text-slate-600 font-medium">You have all the required skills! 🎉</p>
                    <p className="text-sm text-slate-500 mt-1">
                      No missing skills found across {opportunities.length} opportunities. Check back later!
                    </p>
                  </>
                )}
              </div>
            ) : (
              <>
                <p className="text-sm text-slate-500 mb-4">
                  These skills appear in job requirements but are <strong>missing from your resume</strong>. 
                  Learning them will unlock more opportunities!
                </p>
                <div className="grid md:grid-cols-2 gap-4">
                  {skillOpportunities.slice(0, 10).map((item, index) => (
                    <motion.div
                      key={item.skill}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`p-4 rounded-xl border-2 transition-all cursor-pointer ${
                        selectedLearnSkill === item.skill
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                          : 'border-orange-200 dark:border-orange-800 hover:border-indigo-300'
                      }`}
                      onClick={() => setSelectedLearnSkill(item.skill === selectedLearnSkill ? '' : item.skill)}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold text-slate-900 dark:text-white flex items-center space-x-2">
                          <Code className="w-5 h-5 text-indigo-600" />
                          <span>{item.skill}</span>
                        </h3>
                        <span className="px-2 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 rounded-full text-xs font-bold whitespace-nowrap">
                          {item.count} jobs need this
                        </span>
                      </div>
                      
                      {/* Companies requiring this skill */}
                      <div className="flex flex-wrap gap-1 mb-2">
                        {item.requiredBy?.slice(0, 4).map((company, i) => (
                          <span key={i} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded text-xs">
                            {company}
                          </span>
                        ))}
                        {item.requiredBy && item.requiredBy.length > 4 && (
                          <span className="text-xs text-slate-500">+{item.requiredBy.length - 4} more</span>
                        )}
                      </div>

                      {/* Expanded view */}
                      {selectedLearnSkill === item.skill && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          className="space-y-3 mt-3 pt-3 border-t border-slate-200 dark:border-slate-700"
                        >
                          {/* Opportunities needing this skill */}
                          {item.opportunities.length > 0 && (
                            <div>
                              <p className="text-xs font-medium text-slate-500 mb-2">
                                Opportunities requiring {item.skill}:
                              </p>
                              {item.opportunities.map((opp, i) => (
                                <div key={i} className="flex items-center justify-between py-1.5 px-2 bg-white dark:bg-slate-800 rounded-lg mb-1">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium truncate">{opp.title}</p>
                                    <p className="text-xs text-slate-500 truncate">{opp.organization}</p>
                                  </div>
                                  <span className={`text-xs px-1.5 py-0.5 rounded ml-2 ${
                                    opp.category === 'hackathon' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                                  }`}>
                                    {opp.category}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Learning Resources */}
                          <div>
                            <p className="text-xs font-medium text-slate-500 mb-2">
                              🚀 Start Learning {item.skill}:
                            </p>
                            <div className="space-y-2">
                              <a
                                href={`https://www.udemy.com/courses/search/?q=${encodeURIComponent(item.skill)}&sort=highest-rated`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between p-2 bg-white dark:bg-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                              >
                                <div className="flex items-center space-x-2">
                                  <BookOpen className="w-4 h-4 text-purple-600" />
                                  <span className="text-xs">Udemy - Top Rated Courses</span>
                                </div>
                                <ExternalLink size={12} className="text-slate-400" />
                              </a>
                              <a
                                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(item.skill)}+tutorial+for+beginners`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between p-2 bg-white dark:bg-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                              >
                                <div className="flex items-center space-x-2">
                                  <Zap className="w-4 h-4 text-red-600" />
                                  <span className="text-xs">YouTube - Free Tutorials</span>
                                </div>
                                <ExternalLink size={12} className="text-slate-400" />
                              </a>
                              <a
                                href={`https://www.coursera.org/search?query=${encodeURIComponent(item.skill)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between p-2 bg-white dark:bg-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                              >
                                <div className="flex items-center space-x-2">
                                  <Award className="w-4 h-4 text-blue-600" />
                                  <span className="text-xs">Coursera - Get Certified</span>
                                </div>
                                <ExternalLink size={12} className="text-slate-400" />
                              </a>
                              <a
                                href={`https://www.freecodecamp.org/news/search/?query=${encodeURIComponent(item.skill)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between p-2 bg-white dark:bg-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                              >
                                <div className="flex items-center space-x-2">
                                  <Code className="w-4 h-4 text-green-600" />
                                  <span className="text-xs">freeCodeCamp - Free</span>
                                </div>
                                <ExternalLink size={12} className="text-slate-400" />
                              </a>
                            </div>
                          </div>

                          <button
                            onClick={() => window.open(`https://www.google.com/search?q=how+to+learn+${encodeURIComponent(item.skill)}+for+beginners+roadmap+2024`, '_blank')}
                            className="w-full py-2.5 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center space-x-2"
                          >
                            <span>📚 Complete Learning Roadmap for {item.skill}</span>
                            <ArrowRight size={14} />
                          </button>
                        </motion.div>
                      )}
                    </motion.div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Stats Cards */}
          {skillOpportunities.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="glass-card p-4 text-center">
                <div className="text-2xl font-bold text-indigo-600">{skillOpportunities.length}</div>
                <div className="text-xs text-slate-500">Skills to Learn</div>
              </div>
              <div className="glass-card p-4 text-center">
                <div className="text-2xl font-bold text-green-600">
                  {skillOpportunities.reduce((sum, s) => sum + s.count, 0)}
                </div>
                <div className="text-xs text-slate-500">Opportunities Unlocked</div>
              </div>
              <div className="glass-card p-4 text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {userSkills.length}
                </div>
                <div className="text-xs text-slate-500">Your Skills</div>
              </div>
              <div className="glass-card p-4 text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {skillOpportunities.length > 0 ? skillOpportunities[0].skill : '-'}
                </div>
                <div className="text-xs text-slate-500">Top Skill to Learn</div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ANALYZE TAB - Specific opportunity analysis */
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left - Opportunity List */}
          <div className="lg:col-span-1">
            <div className="glass-card p-4 sticky top-20">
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
                        ? 'bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800 border border-transparent'
                    }`}
                  >
                    <p className="text-sm font-medium truncate">{opp.title}</p>
                    <p className="text-xs text-slate-500 truncate">{opp.organization}</p>
                    <span className={`text-xs px-2 py-0.5 rounded mt-1 inline-block ${
                      opp.category === 'hackathon' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {opp.category}
                    </span>
                  </button>
                ))}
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
                <div className="glass-card p-6">
                  <h3 className="font-semibold text-lg mb-2">{analysis.opportunity_title}</h3>
                  <p className="text-sm text-slate-500 mb-4">{analysis.organization}</p>
                  
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Current Match</span>
                    <span className="text-2xl font-bold text-indigo-600">{analysis.currentMatchScore}%</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5">
                    <div
                      className="bg-gradient-to-r from-indigo-600 to-blue-600 h-2.5 rounded-full"
                      style={{ width: `${analysis.currentMatchScore}%` }}
                    />
                  </div>
                </div>

                {analysis.matchingSkills?.length > 0 && (
                  <div className="glass-card p-6">
                    <h3 className="font-semibold mb-3 text-green-700 flex items-center space-x-2">
                      <CheckCircle size={18} />
                      <span>Skills You Have</span>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {analysis.matchingSkills.map((skill, i) => (
                        <span key={i} className="px-3 py-1.5 bg-green-50 dark:bg-green-900/30 text-green-700 rounded-lg text-sm font-medium">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.missingSkills?.length > 0 && (
                  <div className="glass-card p-6">
                    <h3 className="font-semibold mb-3 text-orange-700 flex items-center space-x-2">
                      <AlertCircle size={18} />
                      <span>Skills to Learn</span>
                    </h3>
                    <div className="space-y-3">
                      {analysis.missingSkills.map((skill, i) => (
                        <div key={i} className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                          <div>
                            <span className="font-medium">{skill.skill}</span>
                            <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                              skill.importance === 'critical' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                            }`}>
                              {skill.importance}
                            </span>
                          </div>
                          <a
                            href={`https://www.udemy.com/courses/search/?q=${encodeURIComponent(skill.skill)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-indigo-600 hover:underline flex items-center space-x-1"
                          >
                            <span>Find Course</span>
                            <ExternalLink size={12} />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.roadmap?.length > 0 && (
                  <div className="glass-card p-6">
                    <h3 className="font-semibold mb-4 flex items-center space-x-2">
                      <Clock size={18} className="text-purple-600" />
                      <span>Learning Roadmap</span>
                      <span className="text-sm font-normal text-slate-500">({analysis.estimatedLearningTime})</span>
                    </h3>
                    <div className="space-y-4">
                      {analysis.roadmap.slice(0, 5).map((step, i) => (
                        <div key={i} className="flex items-start space-x-3">
                          <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-sm font-bold text-purple-600">{step.step}</span>
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium">{step.title}</h4>
                            <p className="text-sm text-slate-600 dark:text-slate-400">{step.description}</p>
                            <p className="text-xs text-slate-500 mt-1">⏱ {step.duration}</p>
                            {step.resources?.[0] && (
                              <a
                                href={step.resources[0]}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-indigo-600 hover:underline mt-1 inline-flex items-center space-x-1"
                              >
                                <span>Start Learning</span>
                                <ArrowRight size={12} />
                              </a>
                            )}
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
                <h3 className="text-lg font-semibold mb-2">Analyze an Opportunity</h3>
                <p className="text-sm text-slate-500">
                  Select an internship or hackathon to see what skills you need
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}