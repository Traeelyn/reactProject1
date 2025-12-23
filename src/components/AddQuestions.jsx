import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit3, Save, ArrowLeft, Sparkles, RefreshCw } from 'lucide-react';
import 'bootstrap/dist/css/bootstrap.min.css';
import "../css/AddQuestions.css";
import { useNavigate, useLocation } from "react-router-dom";

// API configuration
const API_BASE_URL = 'https://comp2140a2.uqcloud.net/api';
const AI_SERVER_URL = 'http://localhost:3001'; // The Express server (server.js)
const JWT_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw'; 
const USERNAME = 's4932506'; 

const FormBuilder = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // If editing a question, it'll be passed in location.state
  const editingQuestion = location.state?.questionToEdit || null;

  // ---------------- State ----------------
  const [questions, setQuestions] = useState(
    editingQuestion
      ? [editingQuestion] // editing single question
      : [] // start with empty
  );
  
  const [interviews, setInterviews] = useState([]);
  const [selectedInterviewId, setSelectedInterviewId] = useState(
    editingQuestion?.interview_id || ""
  );
  
  // New state for AI generation
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');

  // ---------------- API Helpers ----------------
  const apiRequest = async (endpoint, method = 'GET', body = null) => {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${JWT_TOKEN}`
      }
    };
    if (body) {
      options.body = JSON.stringify(body);
      if (method === 'POST' || method === 'PATCH') {
        options.headers['Prefer'] = 'return=representation';
      }
    }
    const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  };

  // ---------------- AI Question Generation ----------------
  const generateAIQuestions = async () => {
    if (!selectedInterviewId) {
      alert("Please select an interview first!");
      return;
    }

    const selectedInterview = interviews.find(i => i.id == selectedInterviewId);
    if (!selectedInterview) {
      alert("Selected interview not found!");
      return;
    }

    setIsGenerating(true);
    setGenerationError('');

    try {
      // Create topic from interview title and job role
      const topic = `${selectedInterview.title} for ${selectedInterview.job_role}`;
      
      const response = await fetch(`${AI_SERVER_URL}/api/question`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ topic })
      });

      if (!response.ok) {
        throw new Error(`Failed to generate questions: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.questions || !Array.isArray(data.questions)) {
        throw new Error('Invalid response format from AI service');
      }

      // Handles AI-generated questions and difficulty
      const newQuestions = data.questions.map((q, index) => ({
        id: Date.now() + index,
        interview_id: parseInt(selectedInterviewId),
        question: q.text,       // AI-generated question text
        difficulty: q.difficulty, // AI-generated difficulty
        username: USERNAME
      }));
      

      // Add to existing questions or replace if none exist
      if (questions.length === 0) {
        setQuestions(newQuestions);
      } else {
        setQuestions([...questions, ...newQuestions]);
      }

    } catch (error) {
      console.error('Error generating AI questions:', error);
      setGenerationError(error.message || 'Failed to generate questions. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  // ---------------- Load Interviews ----------------
  useEffect(() => {
    const loadInterviews = async () => {
      try {
        const data = await apiRequest(`/interview?username=eq.${USERNAME}`);
        setInterviews(data);
        
        // If we have interviews but no selected interview, select the first one
        if (data.length > 0 && !selectedInterviewId && !editingQuestion) {
          setSelectedInterviewId(data[0].id);
        }
      } catch (err) {
        console.error("Failed to load interviews:", err);
      }
    };
    
    loadInterviews();
  }, []);

  // ---------------- Form Actions ----------------
  const addQuestion = () => {
    if (!selectedInterviewId) {
      alert("Please select an interview first!");
      return;
    }

    const newQuestion = {
      id: Date.now(), // temp local id
      interview_id: parseInt(selectedInterviewId),
      question: "",
      difficulty: "Easy",
      username: USERNAME
    };
    setQuestions([...questions, newQuestion]);
  };

  const deleteQuestion = (id) => {
    setQuestions(questions.filter(q => q.id !== id));
  };

  const updateQuestion = (id, field, value) => {
    setQuestions(questions.map(q => 
      q.id === id ? { ...q, [field]: value } : q
    ));
  };

  const handleInterviewChange = (interviewId) => {
    setSelectedInterviewId(interviewId);
    setGenerationError(''); // Clear any previous errors
    
    if (interviewId && questions.length === 0) {
      // Add default question when interview is selected and no questions exist
      const defaultQuestion = {
        id: Date.now(),
        interview_id: parseInt(interviewId),
        question: "",
        difficulty: "Easy",
        username: USERNAME
      };
      setQuestions([defaultQuestion]);
    } else {
      // Update all existing questions with the new interview_id
      setQuestions(questions.map(q => ({
        ...q,
        interview_id: parseInt(interviewId)
      })));
    }
  };

  const saveQuestions = async () => {
    if (!selectedInterviewId) {
      alert("Please select an interview first!");
      return;
    }

    try {
      for (const q of questions) {
        const payload = {
          interview_id: parseInt(selectedInterviewId),
          question: q.question,
          difficulty: q.difficulty,
          username: USERNAME
        };

        if (editingQuestion?.id) {
          // update
          await apiRequest(`/question?id=eq.${editingQuestion.id}`, 'PATCH', payload);
        } else {
          // insert
          await apiRequest('/question', 'POST', payload);
        }
      }
      navigate("/Questions");
    } catch (err) {
      console.error("Failed to save questions:", err);
    }
  };

  const handleCancel = () => {
    navigate("/Questions");
  };

  const getSelectedInterviewTitle = () => {
    const interview = interviews.find(i => i.id == selectedInterviewId);
    return interview ? interview.title : "Select Interview";
  };

  // ---------------- UI ----------------
  return (
    <div className='forms'>
      <div className="question-form-container">
        {/* Back Button */}
        <button 
          onClick={handleCancel}
          className="btn btn-link text-primary p-0 mb-3 d-flex align-items-center"
          style={{ textDecoration: 'none' }}
        >
          <ArrowLeft size={20} className="me-2" />
          Back to questions
        </button>

        {/* Interview Selection */}
        <div className="card mb-4">
          <div className="card-body">
            <h5 className="card-title mb-3">Select Interview</h5>
            {interviews.length > 0 ? (
              <div className="mb-3">
                <label className="form-label fw-bold">
                  Interview <span className="text-danger">*</span>
                </label>
                <select
                  value={selectedInterviewId}
                  onChange={(e) => handleInterviewChange(e.target.value)}
                  className="form-select form-select-lg"
                >
                  <option value="">Choose an interview...</option>
                  {interviews.map(interview => (
                    <option key={interview.id} value={interview.id}>
                      {interview.title} - {interview.job_role}
                    </option>
                  ))}
                </select>
                {selectedInterviewId && (
                  <div className="mt-2">
                    <small className="text-muted">
                      Selected: {getSelectedInterviewTitle()}
                    </small>
                  </div>
                )}
              </div>
            ) : (
              <div className="alert alert-warning">
                <strong>No interviews found!</strong> You need to create an interview first before adding questions.
                <div className="mt-2">
                  <button 
                    onClick={() => navigate("/AddInterview")} 
                    className="btn btn-sm btn-primary"
                  >
                    Create Interview
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* AI Generation Section */}
        {selectedInterviewId && (
          <div className="card mb-4">
            <div className="card-body">
              <h5 className="card-title d-flex align-items-center">
                <Sparkles size={20} className="me-2 text-primary" />
                AI Question Generator
              </h5>
              <p className="card-text text-muted">
                Generate relevant interview questions automatically based on your interview topic.
              </p>
              
              {generationError && (
                <div className="alert alert-danger mb-3">
                  <strong>Error:</strong> {generationError}
                </div>
              )}

              <button
                onClick={generateAIQuestions}
                disabled={!selectedInterviewId || isGenerating}
                className="btn btn-primary d-flex align-items-center"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw size={16} className="me-2 spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} className="me-2" />
                    Generate AI Questions
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Questions Section */}
        {selectedInterviewId && questions.length === 0 && (
          <div className="text-center py-4">
            <p className="text-muted">Select an interview above to start adding questions, or use AI to generate them automatically.</p>
          </div>
        )}

        {questions.map((question, index) => (
          <div key={question.id} className="card mb-3">
            <div className="card-body">
              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">Question {index + 1}</span>
                <button
                  onClick={() => deleteQuestion(question.id)}
                  className="btn btn-sm btn-outline-danger"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="mb-3">
                <label className="form-label">Question Text</label>
                <input
                  type="text"
                  value={question.question || ""}
                  onChange={(e) => updateQuestion(question.id, 'question', e.target.value)}
                  placeholder="Add question here"
                  className="form-control"
                />
              </div>

              <div className="mb-2">
                <label className="form-label">Difficulty:</label>
                <select
                  value={question.difficulty || "Easy"}
                  onChange={(e) => updateQuestion(question.id, 'difficulty', e.target.value)}
                  className="form-select"
                >
                  <option value="Easy">Easy</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            </div>
          </div>
        ))}

        <button
          onClick={addQuestion}
          className="btn btn-outline-primary w-100 mb-4"
          disabled={!selectedInterviewId || interviews.length === 0}
        >
          <Plus size={20} className="me-2" />
          {questions.length === 0 ? 'Add First Question' : 'Add Another Question'}
        </button>

        {questions.length > 0 && (
          <div className="card">
            <div className="card-body d-flex justify-content-between align-items-center">
              <div>
                <h5 className="card-title">Summary</h5>
                <p className="card-text">
                  You have {questions.length} question{questions.length !== 1 ? 's' : ''} for "{getSelectedInterviewTitle()}".
                </p>
              </div>
              <button
                onClick={saveQuestions}
                className="btn btn-success d-flex align-items-center gap-2"
                disabled={!selectedInterviewId}
              >
                <Save size={20} />
                Save
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FormBuilder;