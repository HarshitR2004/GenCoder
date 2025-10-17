/**
 * MatchLobby Component - Real-time competitive coding match interface
 * 
 * Features:
 * - WebSocket connection for real-time match updates
 * - Match creation and joining functionality
 * - Live player status and typing indicators
 * - Code submission and match results
 * - Responsive design with Tailwind CSS
 * 
 * Props:
 * - user: Current authenticated user object
 * - onMatchComplete: Callback when match ends
 */

import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';

const MatchLobby = ({ user, onMatchComplete }) => {
  // WebSocket and connection state
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  
  // Match state
  const [currentMatch, setCurrentMatch] = useState(null);
  const [matchCode, setMatchCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  const [messages, setMessages] = useState([]);
  
  // UI state
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [showCreateMatch, setShowCreateMatch] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [selectedQuestionId, setSelectedQuestionId] = useState('');
  
  // Refs
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  
  // Load available questions on component mount
  useEffect(() => {
    fetchQuestions();
    return () => {
      disconnect();
    };
  }, []);
  
  // Auto-scroll messages to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  const fetchQuestions = async () => {
    try {
      const response = await fetch('/api/questions/', {
        headers: {
          'Authorization': `Bearer ${user.access_token}`,
          'Content-Type': 'application/json',
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setQuestions(data.results || []);
        if (data.results?.length > 0) {
          setSelectedQuestionId(data.results[0].id);
        }
      }
    } catch (error) {
      console.error('Error fetching questions:', error);
      toast.error('Failed to load questions');
    }
  };
  
  const connectToMatch = (code) => {
    if (socketRef.current) {
      disconnect();
    }
    
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/matches/${code.toUpperCase()}/`;
    
    addMessage('info', `Connecting to match ${code}...`);
    
    const newSocket = new WebSocket(wsUrl);
    
    newSocket.onopen = () => {
      setIsConnected(true);
      setConnectionError(null);
      setSocket(newSocket);
      socketRef.current = newSocket;
      addMessage('success', `Connected to match ${code}`);
      toast.success('Connected to match!');
    };
    
    newSocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      handleWebSocketMessage(data);
    };
    
    newSocket.onclose = (event) => {
      setIsConnected(false);
      setSocket(null);
      socketRef.current = null;
      
      const reason = event.code === 1000 ? 'Normal closure' : 
                    event.code === 4004 ? 'Match not found' :
                    event.code === 4003 ? 'Unauthorized' :
                    'Connection lost';
      
      addMessage('error', `Disconnected: ${reason}`);
      
      if (event.code !== 1000) {
        setConnectionError(reason);
        toast.error(`Connection failed: ${reason}`);
      }
    };
    
    newSocket.onerror = (error) => {
      addMessage('error', 'WebSocket connection error');
      console.error('WebSocket error:', error);
    };
  };
  
  const disconnect = () => {
    if (socketRef.current) {
      socketRef.current.close();
    }
    setSocket(null);
    socketRef.current = null;
    setIsConnected(false);
    setCurrentMatch(null);
    setConnectionError(null);
  };
  
  const handleWebSocketMessage = (data) => {
    console.log('WebSocket message:', data);
    
    switch (data.type) {
      case 'match_state':
        setCurrentMatch(data.match);
        addMessage('info', 'Match state updated');
        break;
        
      case 'user_joined':
        addMessage('success', `${data.username} joined the match`);
        toast.success(`${data.username} joined!`);
        break;
        
      case 'user_left':
        addMessage('info', `${data.username} left the match`);
        toast(`${data.username} left the match`, { icon: '👋' });
        break;
        
      case 'match_updated':
        setCurrentMatch(data.match);
        addMessage('success', 'Match updated');
        break;
        
      case 'match_started':
        addMessage('success', 'Match has started! 🚀');
        toast.success('Match started! Time to code!', { duration: 4000 });
        break;
        
      case 'solution_submitted':
        const isCurrentUser = data.username === user.username;
        addMessage('success', `${data.username} submitted their solution`);
        toast.success(
          isCurrentUser ? 'Your solution submitted!' : `${data.username} finished!`,
          { duration: 3000 }
        );
        break;
        
      case 'typing_status':
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          if (data.is_typing) {
            newSet.add(data.username);
          } else {
            newSet.delete(data.username);
          }
          return newSet;
        });
        break;
        
      case 'error':
        addMessage('error', data.message);
        toast.error(data.message);
        break;
        
      default:
        addMessage('info', `Unknown message: ${data.type}`);
    }
  };
  
  const sendWebSocketMessage = (message) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    } else {
      toast.error('Not connected to match');
    }
  };
  
  const addMessage = (type, text) => {
    setMessages(prev => [...prev, {
      id: Date.now(),
      type,
      text,
      timestamp: new Date().toLocaleTimeString()
    }]);
  };
  
  const createMatch = async () => {
    if (!selectedQuestionId) {
      toast.error('Please select a question');
      return;
    }
    
    try {
      const response = await fetch('/api/matches/create/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${user.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question_id: selectedQuestionId,
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        const newMatchCode = data.match.code;
        setMatchCode(newMatchCode);
        connectToMatch(newMatchCode);
        setShowCreateMatch(false);
        toast.success(`Match created with code: ${newMatchCode}`);
      } else {
        toast.error(data.error || 'Failed to create match');
      }
    } catch (error) {
      console.error('Error creating match:', error);
      toast.error('Failed to create match');
    }
  };
  
  const joinMatch = () => {
    if (!matchCode.trim()) {
      toast.error('Please enter a match code');
      return;
    }
    
    setIsJoining(true);
    connectToMatch(matchCode);
    setTimeout(() => setIsJoining(false), 2000);
  };
  
  const joinAsGuest = () => {
    sendWebSocketMessage({ type: 'join_match' });
  };
  
  const startMatch = () => {
    sendWebSocketMessage({ type: 'start_match' });
  };
  
  const leaveMatch = () => {
    sendWebSocketMessage({ type: 'leave_match' });
    disconnect();
  };
  
  const getUserRole = () => {
    if (!currentMatch || !user) return null;
    
    if (currentMatch.host?.id === user.id) return 'host';
    if (currentMatch.guest?.id === user.id) return 'guest';
    return 'spectator';
  };
  
  const canJoinMatch = () => {
    return currentMatch && !currentMatch.guest && currentMatch.host?.id !== user.id;
  };
  
  const canStartMatch = () => {
    return currentMatch && 
           currentMatch.status === 'waiting' && 
           currentMatch.host?.id === user.id && 
           currentMatch.guest;
  };
  
  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      
      {/* Connection Status */}
      <div className={`rounded-lg p-4 ${isConnected ? 'bg-green-500 border border-green-200' : 'bg-red-500 border border-red-200'}`}>
        <div className="flex items-center space-x-2">
          <span className="font-medium">
            {isConnected ? `Connected to match: ${currentMatch?.match_code || matchCode}` : 'Disconnected'}
          </span>
        </div>
        {connectionError && (
          <p className="text-red-600 text-sm mt-2">Error: {connectionError}</p>
        )}
      </div>
      
      {/* Match Actions */}
      {!isConnected && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Join Existing Match */}
          <div className="bg-slate-800 rounded-lg border border-white shadow-md p-6">
            <h2 className="text-4xl font-semibold mb-4">Enter Code to Join</h2>
            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  value={matchCode}
                  onChange={(e) => setMatchCode(e.target.value.toUpperCase())}
                  placeholder="Enter code"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  maxLength={6}
                  disabled={isJoining}
                />
              </div>
              <button
                onClick={joinMatch}
                disabled={isJoining || !matchCode.trim()}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {isJoining ? 'Connecting...' : 'Join Match'}
              </button>
            </div>
          </div>
          
          {/* Create New Match */}
          <div className="bg bg-slate-800 border border-white rounded-lg shadow-md p-4">
            <h2 className="text-xl font-semibold mb-4">Create Match</h2>
            {!showCreateMatch ? (
              <button
                onClick={() => setShowCreateMatch(true)}
                className="w-full bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors"
              >
                Create New Match
              </button>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Select Question
                  </label>
                  <select
                    value={selectedQuestionId}
                    onChange={(e) => setSelectedQuestionId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    {questions.map(q => (
                      <option key={q.id} value={q.id}>
                        {q.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={createMatch}
                    className="flex-1 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors"
                  >
                    Create
                  </button>
                  <button
                    onClick={() => setShowCreateMatch(false)}
                    className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Match Interface */}
      {isConnected && currentMatch && (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Match Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Match Details */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-xl font-semibold">Match: {currentMatch.match_code}</h2>
                  <p className="text-gray-600">Question: {currentMatch.question_title}</p>
                  <p className="text-sm text-gray-500 capitalize">Status: {currentMatch.status}</p>
                  {currentMatch.started_at && (
                    <p className="text-sm text-gray-500">
                      Started: {new Date(currentMatch.started_at).toLocaleString()}
                    </p>
                  )}
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  currentMatch.status === 'waiting' ? 'bg-yellow-100 text-yellow-800' :
                  currentMatch.status === 'started' ? 'bg-blue-100 text-blue-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {currentMatch.status}
                </span>
              </div>
              
              {/* Players */}
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-md">
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium">
                    H
                  </div>
                  <div>
                    <p className="font-medium">Host</p>
                    <p className="text-sm text-gray-600">{currentMatch.host?.username || 'Unknown'}</p>
                  </div>
                  {getUserRole() === 'host' && <span className="text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded">You</span>}
                </div>
                
                <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-md">
                  <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-medium">
                    G
                  </div>
                  <div>
                    <p className="font-medium">Guest</p>
                    <p className="text-sm text-gray-600">
                      {currentMatch.guest?.username || 'Waiting...'}
                    </p>
                  </div>
                  {getUserRole() === 'guest' && <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded">You</span>}
                </div>
              </div>
              
              {/* Typing Indicator */}
              {typingUsers.size > 0 && (
                <div className="text-sm text-gray-500 italic">
                  {Array.from(typingUsers).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'} typing...
                </div>
              )}
              
              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 mt-4">
                {canJoinMatch() && (
                  <button
                    onClick={joinAsGuest}
                    className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
                  >
                    Join as Guest
                  </button>
                )}
                
                {canStartMatch() && (
                  <button
                    onClick={startMatch}
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Start Match
                  </button>
                )}
                
                {getUserRole() !== 'spectator' && (
                  <button
                    onClick={leaveMatch}
                    className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors"
                  >
                    {getUserRole() === 'host' ? 'Cancel Match' : 'Leave Match'}
                  </button>
                )}
                
                <button
                  onClick={disconnect}
                  className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600 transition-colors"
                >
                  Disconnect
                </button>
              </div>
            </div>
            
            {/* Code Editor Placeholder */}
            {currentMatch.status === 'started' && getUserRole() !== 'spectator' && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold mb-4">💻 Code Editor</h3>
                <div className="bg-gray-100 rounded-md p-4 min-h-[300px] flex items-center justify-center">
                  <p className="text-gray-600">Monaco Editor will be integrated here</p>
                </div>
                <button
                  onClick={() => sendWebSocketMessage({ type: 'submit_solution', code: 'console.log("Hello")' })}
                  className="mt-4 bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition-colors"
                >
                  Submit Solution
                </button>
              </div>
            )}
          </div>
          
          {/* Live Activity Feed */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold mb-4">📡 Live Activity</h3>
            <div className="h-96 overflow-y-auto space-y-2">
              {messages.map(msg => (
                <div key={msg.id} className={`p-2 rounded text-sm ${
                  msg.type === 'error' ? 'bg-red-50 text-red-700' :
                  msg.type === 'success' ? 'bg-green-50 text-green-700' :
                  'bg-gray-50 text-gray-700'
                }`}>
                  <span className="text-xs text-gray-500">[{msg.timestamp}]</span>
                  <p>{msg.text}</p>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <button
              onClick={() => setMessages([])}
              className="mt-2 text-sm text-gray-500 hover:text-gray-700"
            >
              Clear Messages
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MatchLobby;
