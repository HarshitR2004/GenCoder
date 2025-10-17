import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Login from './pages/Login'
import Questions from './pages/Questions'
import QuestionSolve from './pages/QuestionSolve'
import QuestionForm from './pages/QuestionForm'
import MatchLobby from './components/MatchLobby'
import Navbar from './components/Navbar'

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? children : <Navigate to="/login" />
}

function AppContent() {
  const { isAuthenticated, loading, user } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-base-100">
      {isAuthenticated && <Navbar />}
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          }
        }}
      />
      <Routes>
        {/* Redirect root path based on authentication status */}
        <Route 
          path="/" 
          element={
            isAuthenticated ? <Navigate to="/questions" replace /> : <Navigate to="/login" replace />
          } 
        />
        
        <Route 
          path="/login" 
          element={!isAuthenticated ? <Login /> : <Navigate to="/questions" />} 
        />
        
        <Route path="/questions" element={
          <ProtectedRoute>
            <Questions />
          </ProtectedRoute>
        } />
        
        <Route path="/questions/:id" element={
          <ProtectedRoute>
            <QuestionSolve />
          </ProtectedRoute>
        } />
        
        <Route path="/matches" element={
          <ProtectedRoute>
            <MatchLobby user={user} />
          </ProtectedRoute>
        } />
        
        <Route path="/questions/new" element={
          <ProtectedRoute>
            <QuestionForm />
          </ProtectedRoute>
        } />
        
        <Route path="/questions/:id/edit" element={
          <ProtectedRoute>
            <QuestionForm />
          </ProtectedRoute>
        } />
        
        {/* Catch all route - redirect to appropriate page */}
        <Route 
          path="*" 
          element={
            isAuthenticated ? <Navigate to="/questions" replace /> : <Navigate to="/login" replace />
          } 
        />
      </Routes>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
