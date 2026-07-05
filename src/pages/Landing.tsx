import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, Zap, Target, Brain, Upload, Star, ArrowRight,
  CheckCircle, Shield, Clock, Users, Award
} from 'lucide-react';

export default function Landing() {
  const navigate = useNavigate();

  const features = [
    {
      icon: Brain,
      title: 'AI-Powered Matching',
      description: 'Semantic AI understands your complete profile beyond keywords',
      color: 'from-blue-500 to-indigo-600'
    },
    {
      icon: Upload,
      title: 'Smart Resume Parsing',
      description: 'Upload once, let AI extract skills, projects, and experience',
      color: 'from-purple-500 to-pink-600'
    },
    {
      icon: Target,
      title: 'Skill Gap Analysis',
      description: 'Identify missing skills with personalized learning roadmaps',
      color: 'from-green-500 to-emerald-600'
    },
    {
      icon: Zap,
      title: 'Real-Time Updates',
      description: 'Never miss deadlines with smart notifications',
      color: 'from-orange-500 to-red-600'
    },
    {
      icon: Shield,
      title: 'Verified Opportunities',
      description: 'Curated listings from trusted organizations worldwide',
      color: 'from-cyan-500 to-blue-600'
    },
    {
      icon: Star,
      title: 'Match Score Insights',
      description: 'Understand why each opportunity matches your profile',
      color: 'from-yellow-500 to-amber-600'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-lg bg-white/70 border-b border-slate-200/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-8 h-8 text-indigo-600" />
              <span className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                OpportuNext
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <button onClick={() => navigate('/login')} className="text-slate-600 hover:text-slate-900 font-medium">
                Sign In
              </button>
              <button onClick={() => navigate('/register')} className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors">
                Get Started
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-2 bg-indigo-50 px-4 py-2 rounded-full mb-8"
          >
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span className="text-sm font-medium text-indigo-600">AI-Powered Opportunity Discovery</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-900 bg-clip-text text-transparent"
          >
            Discover Opportunities<br />That Actually Match You.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-slate-600 max-w-2xl mx-auto mb-10"
          >
            Upload your resume once and let AI discover internships, research opportunities, 
            scholarships, hackathons, and competitions tailored specifically to your background.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <button onClick={() => navigate('/register')} className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-semibold text-lg hover:bg-indigo-700 transition-all flex items-center justify-center space-x-2">
              <span>Get Started Free</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <button className="px-8 py-4 bg-white text-slate-700 rounded-xl font-semibold text-lg hover:shadow-lg transition-all border border-slate-200">
              Explore Demo
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto"
          >
            {[
              { value: '10K+', label: 'Active Students' },
              { value: '50K+', label: 'Opportunities' },
              { value: '95%', label: 'Match Accuracy' },
              { value: '80%', label: 'Success Rate' }
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="text-3xl font-bold text-indigo-600">{stat.value}</div>
                <div className="text-sm text-slate-600">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white/50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Why Choose OpportuNext?</h2>
            <p className="text-xl text-slate-600">Powered by advanced AI to revolutionize your opportunity discovery</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-2xl p-8 shadow-lg shadow-slate-200/50 border border-slate-100 hover:shadow-xl transition-all"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${feature.color} flex items-center justify-center mb-6`}>
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-slate-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-3xl p-12 shadow-2xl">
            <h2 className="text-4xl font-bold text-white mb-4">Ready to Find Your Perfect Opportunity?</h2>
            <p className="text-xl text-indigo-100 mb-8">Join thousands of students who've found their dream opportunities</p>
            <button onClick={() => navigate('/register')} className="px-8 py-4 bg-white text-indigo-600 rounded-xl font-semibold text-lg hover:shadow-xl transition-all">
              Get Started Free
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Sparkles className="w-6 h-6 text-indigo-400" />
            <span className="text-xl font-bold">OpportuNext</span>
          </div>
          <p className="text-slate-400">© 2024 OpportuNext. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}