import { useState, useEffect } from 'react';
import { 
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '@/lib/firebase';
import { User } from '@/types';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('Setting up auth listener...');
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log('Auth state changed:', firebaseUser?.email);
      if (firebaseUser) {
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          console.log('User doc exists');
          setUser({ id: firebaseUser.uid, ...userDoc.data() } as User);
        } else {
          console.log('Creating new user profile...');
          const newUser = await createUserProfile(firebaseUser);
          setUser(newUser);
        }
      } else {
        console.log('No user');
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const createUserProfile = async (firebaseUser: FirebaseUser): Promise<User> => {
    const userData: User = {
      id: firebaseUser.uid,
      email: firebaseUser.email || '',
      name: firebaseUser.displayName || 'Student',
      avatar: firebaseUser.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(firebaseUser.displayName || 'Student')}&background=6366f1&color=fff`,
      profileStrength: 0,
      aiMatchScore: 0,
      createdAt: new Date().toISOString(),
      preferences: {
        theme: 'light',
        notifications: {
          email: true,
          push: true,
          newOpportunities: true,
          deadlineReminders: true,
          profileUpdates: true,
          weeklyDigest: true,
        },
        privacy: {
          profileVisibility: 'public',
          showEmail: false,
          showPhone: false,
          dataSharing: true,
        },
      },
    };

    try {
      await setDoc(doc(db, 'users', firebaseUser.uid), userData);
      console.log('User profile created in Firestore');
    } catch (error) {
      console.error('Error creating user profile:', error);
    }
    
    return userData;
  };

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    console.log('Google login successful:', result.user.email);
    return result.user;
  };

  const loginWithEmail = async (email: string, password: string) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    console.log('Email login successful:', result.user.email);
    return result.user;
  };

  const registerWithEmail = async (name: string, email: string, password: string) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName: name });
    console.log('Registration successful:', result.user.email);
    // Create user profile in Firestore
    await createUserProfile(result.user);
    return result.user;
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
  };

  return {
    user,
    loading,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    logout,
  };
}