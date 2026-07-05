import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import { 
  Upload, GraduationCap, MapPin, Briefcase,
  Star, Sparkles, Code, FolderGit2, BookOpen,
  Award, Heart, TrendingUp
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1 }
};

export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    try {
      const { data } = await api.get(`/api/profile/${user?.id}`);
      if (data && Object.keys(data).length > 0) {
        setProfile(data);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    onDrop: async (acceptedFiles) => {
      const file = acceptedFiles[0];
      if (!file) return;

      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      
      try {
        const { data } = await api.post(
          `/api/profile/upload-resume?user_id=${user?.id}`,
          formData,
          {
            headers: { 'Content-Type': 'multipart/form-data' }
          }
        );
        
        console.log('Backend response:', data);
        
        setProfile(data.profile);
        
        const skillsCount = data.profile?.skills?.length || 0;
        const projectCount = data.profile?.projects?.length || 0;
        
        toast.success(
          `✅ Extracted ${skillsCount} skills and ${projectCount} projects!`,
          { duration: 3000 }
        );
        
        if (skillsCount > 0) {
          setTimeout(() => {
            navigate('/recommendations');
          }, 2000);
        }
        
      } catch (error: any) {
        console.error('Upload error:', error);
        toast.error(error.response?.data?.detail || 'Failed to upload resume');
      } finally {
        setUploading(false);
      }
    }
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-64 rounded-2xl"></div>
        <div className="skeleton h-48 rounded-2xl"></div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">My Profile</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            {profile?.skills?.length 
              ? `AI extracted ${profile.skills.length} skills from your resume`
              : 'Upload your resume to get started'}
          </p>
        </div>
        {profile?.skills?.length > 0 && (
          <button
            onClick={() => navigate('/recommendations')}
            className="btn-primary flex items-center space-x-2"
          >
            <Star size={18} />
            <span>View My Matches</span>
          </button>
        )}
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Skills Summary - REPLACED Profile Strength */}
          <motion.div variants={itemVariants} className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-4">Skills Summary</h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
                <Code className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-blue-600">{profile?.skills?.length || 0}</div>
                <div className="text-xs text-slate-500 mt-1">Skills Extracted</div>
              </div>
              <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-xl">
                <FolderGit2 className="w-6 h-6 text-green-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-green-600">{profile?.projects?.length || 0}</div>
                <div className="text-xs text-slate-500 mt-1">Projects Found</div>
              </div>
              <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-xl">
                <GraduationCap className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-purple-600">{profile?.education?.length || 0}</div>
                <div className="text-xs text-slate-500 mt-1">Education</div>
              </div>
            </div>
            {/* Additional stats */}
            <div className="grid grid-cols-3 gap-4 mt-4">
              <div className="text-center p-3 bg-orange-50 dark:bg-orange-900/20 rounded-xl">
                <Award className="w-5 h-5 text-orange-600 mx-auto mb-1" />
                <div className="text-lg font-bold text-orange-600">{profile?.certifications?.length || 0}</div>
                <div className="text-xs text-slate-500">Certifications</div>
              </div>
              <div className="text-center p-3 bg-pink-50 dark:bg-pink-900/20 rounded-xl">
                <Briefcase className="w-5 h-5 text-pink-600 mx-auto mb-1" />
                <div className="text-lg font-bold text-pink-600">{profile?.experience?.length || 0}</div>
                <div className="text-xs text-slate-500">Experience</div>
              </div>
              <div className="text-center p-3 bg-teal-50 dark:bg-teal-900/20 rounded-xl">
                <Heart className="w-5 h-5 text-teal-600 mx-auto mb-1" />
                <div className="text-lg font-bold text-teal-600">{profile?.interests?.length || 0}</div>
                <div className="text-xs text-slate-500">Interests</div>
              </div>
            </div>
          </motion.div>

          {/* Resume Upload */}
          <motion.div variants={itemVariants} className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">
                {profile?.skills?.length ? '📄 Update Resume' : '📄 Upload Resume'}
              </h2>
              {profile?.skills?.length > 0 && (
                <span className="text-sm text-green-600 bg-green-50 dark:bg-green-900/20 px-3 py-1 rounded-full">
                  ✅ Resume uploaded
                </span>
              )}
            </div>
            <div
              {...getRootProps()}
              className={cn(
                "border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer",
                isDragActive ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20" : "border-slate-300 dark:border-slate-600 hover:border-indigo-400"
              )}
            >
              <input {...getInputProps()} />
              <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
              {uploading ? (
                <div>
                  <div className="animate-spin w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full mx-auto mb-2"></div>
                  <p className="text-slate-600 dark:text-slate-400 font-medium">
                    🤖 AI is analyzing your resume...
                  </p>
                  <p className="text-sm text-slate-500 mt-1">
                    Extracting skills, projects, education...
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
                    {isDragActive ? 'Drop your resume here' : 
                     profile?.skills?.length ? 'Drag & drop to re-upload' : 'Drag & drop your resume'}
                  </p>
                  <p className="text-sm text-slate-500">
                    PDF only • Max 10MB • AI-powered extraction
                  </p>
                </>
              )}
            </div>
            {profile?.skills?.length > 0 && (
              <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <p className="text-sm text-green-700 dark:text-green-400">
                  ✅ {profile.skills.length} skills, {profile.projects?.length || 0} projects, and {profile.education?.length || 0} education entries extracted
                </p>
              </div>
            )}
          </motion.div>

          {/* AI Summary */}
          {profile?.aiSummary && (
            <motion.div variants={itemVariants} className="glass-card p-6">
              <h2 className="text-lg font-semibold mb-3 flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-yellow-500" />
                <span>AI-Generated Summary</span>
              </h2>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{profile.aiSummary}</p>
            </motion.div>
          )}

          {/* Skills List */}
          <motion.div variants={itemVariants} className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-4">
              Skills ({profile?.skills?.length || 0})
            </h2>
            {profile?.skills?.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill: any, index: number) => (
                  <span
                    key={index}
                    className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 rounded-lg text-sm font-medium"
                  >
                    {skill.name || skill}
                    <span className="ml-2 text-xs text-indigo-400 capitalize">
                      • {skill.level || 'intermediate'}
                    </span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No skills yet. Upload your resume for AI-powered skill extraction.</p>
            )}
          </motion.div>

          {/* Projects */}
          {profile?.projects?.length > 0 && (
            <motion.div variants={itemVariants} className="glass-card p-6">
              <h2 className="text-lg font-semibold mb-4">
                Projects ({profile.projects.length})
              </h2>
              <div className="space-y-3">
                {profile.projects.map((project: any, index: number) => (
                  <div key={index} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                    <h4 className="font-medium text-slate-900 dark:text-white">
                      {project.title || project.name || 'Project'}
                    </h4>
                    {project.description && (
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                        {project.description}
                      </p>
                    )}
                    {project.technologies?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {project.technologies.map((tech: string, i: number) => (
                          <span key={i} className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded text-xs">
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* User Info Card */}
          <motion.div variants={itemVariants} className="glass-card p-6">
            <div className="text-center">
              <img
                src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&background=6366f1&color=fff&size=128`}
                alt={user?.name}
                className="w-24 h-24 rounded-full mx-auto mb-4"
              />
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white">{user?.name}</h3>
              <p className="text-sm text-slate-500">{user?.email}</p>
            </div>
            <div className="mt-6 space-y-3">
              <div className="flex items-center space-x-3 text-sm">
                <GraduationCap size={16} className="text-slate-400" />
                <span className="text-slate-600 dark:text-slate-400">
                  {profile?.education?.[0]?.institution || 'No education added'}
                </span>
              </div>
              <div className="flex items-center space-x-3 text-sm">
                <MapPin size={16} className="text-slate-400" />
                <span className="text-slate-600 dark:text-slate-400">
                  {profile?.preferredLocation?.[0] || 'No location set'}
                </span>
              </div>
              <div className="flex items-center space-x-3 text-sm">
                <Briefcase size={16} className="text-slate-400" />
                <span className="text-slate-600 dark:text-slate-400">
                  {profile?.preferredCareerDomain?.[0] || 'No career domain'}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Education */}
          <motion.div variants={itemVariants} className="glass-card p-6">
            <h2 className="text-lg font-semibold mb-4">Education</h2>
            {profile?.education?.length > 0 ? (
              profile.education.map((edu: any, index: number) => (
                <div key={index} className="mb-4 last:mb-0 pb-4 last:pb-0 border-b border-slate-100 dark:border-slate-700 last:border-0">
                  <h4 className="font-medium text-slate-900 dark:text-white">{edu.institution}</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {edu.degree} {edu.field ? `in ${edu.field}` : ''}
                  </p>
                  <p className="text-xs text-slate-500">{edu.startYear} - {edu.endYear || 'Present'}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">Upload your resume to extract education details.</p>
            )}
          </motion.div>

          {/* Experience */}
          {profile?.experience?.length > 0 && (
            <motion.div variants={itemVariants} className="glass-card p-6">
              <h2 className="text-lg font-semibold mb-4">Experience</h2>
              {profile.experience.map((exp: any, index: number) => (
                <div key={index} className="mb-4 last:mb-0 pb-4 last:pb-0 border-b border-slate-100 dark:border-slate-700 last:border-0">
                  <h4 className="font-medium text-slate-900 dark:text-white">
                    {exp.role || exp.title || 'Role'}
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {exp.company || exp.organization || 'Company'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {exp.duration || ''}
                  </p>
                </div>
              ))}
            </motion.div>
          )}

          {/* Certifications */}
          {profile?.certifications?.length > 0 && (
            <motion.div variants={itemVariants} className="glass-card p-6">
              <h2 className="text-lg font-semibold mb-4">Certifications</h2>
              {profile.certifications.map((cert: any, index: number) => (
                <div key={index} className="mb-3 last:mb-0">
                  <h4 className="font-medium text-sm text-slate-900 dark:text-white">
                    {cert.name || cert.title || 'Certification'}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {cert.issuer} {cert.date ? `• ${cert.date}` : ''}
                  </p>
                </div>
              ))}
            </motion.div>
          )}

          {/* Interests */}
          {profile?.interests?.length > 0 && (
            <motion.div variants={itemVariants} className="glass-card p-6">
              <h2 className="text-lg font-semibold mb-4">Interests</h2>
              <div className="flex flex-wrap gap-2">
                {profile.interests.map((interest: string, index: number) => (
                  <span key={index} className="px-3 py-1.5 bg-pink-50 dark:bg-pink-900/20 text-pink-700 dark:text-pink-400 rounded-lg text-sm">
                    {interest}
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}