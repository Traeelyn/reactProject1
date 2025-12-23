import React, { useState, useEffect } from "react";
import "../css/Interviews.css";
import 'bootstrap/dist/css/bootstrap.min.css';
import { useNavigate } from "react-router-dom";
import { Edit3, Trash2 } from "lucide-react";
import AddButton from "../reusableComponents/AddBtn";

// API configuration
const API_BASE_URL = 'https://comp2140a2.uqcloud.net/api';
const JWT_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic3R1ZGVudCIsInVzZXJuYW1lIjoiczQ5MzI1MDYifQ.pYCQKu8aPsH38hrWCeeCxvV9-pd5RPpqEyFBa8wWdQw'; 
const USERNAME = 's4932506'; 

function Interviews() {
    
    const navigate = useNavigate();
    const [interviews, setInterviews] = useState([]);
    const [questions, setQuestions] = useState([]);
    const [applicants, setApplicants] = useState([]); 
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState("All Status");

    // Navigate to AddInterview for new form
    const goToAddInterview = () => {
        navigate("/AddInterview");
    };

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
        }
        const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
        if (!res.ok) throw new Error(`API error ${res.status}: ${res.statusText}`);
        
        // Handle empty responses (common with DELETE operations)
        const contentType = res.headers.get('content-type');
        if (method === 'DELETE' || res.status === 204 || !contentType?.includes('application/json')) {
            return null;
        }
        
        const text = await res.text();
        return text ? JSON.parse(text) : null;
    };

    // ---------------- Load Data ----------------
    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                const [interviewsData, questionsData, applicantData] = await Promise.all([
                    apiRequest(`/interview?username=eq.${USERNAME}`),
                    apiRequest(`/question?username=eq.${USERNAME}`),
                    apiRequest(`/applicant?username=eq.${USERNAME}`)
                ]);
                
                setInterviews(interviewsData);
                setQuestions(questionsData);
                setApplicants(applicantData);
            } catch (err) {
                console.error("Failed to load data:", err);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    // Filter interviews based on status
    const filteredInterviews = interviews.filter(interview => {
        if (statusFilter === "All Status") return true;
        return interview.status === statusFilter;
    });

    // Count questions for a specific interview 
    const getQuestionCount = (interviewId) => {
        return questions.filter(q => q.interview_id === interviewId).length;
    };

    // Count applicants for a specific interview 
    const getApplicantCount = (interviewId) => {
        return applicants.filter(a => a.interview_id === interviewId).length;
    };

    // Get applicant status counts for a specific interview
    const getApplicantStatusCounts = (interviewId) => {
        const interviewApplicants = applicants.filter(a => a.interview_id === interviewId);
        return {
            completed: interviewApplicants.filter(a => a.interview_status === 'Completed').length,
            inProgress: interviewApplicants.filter(a => a.interview_status === 'In Progress').length,
            notStarted: interviewApplicants.filter(a => a.interview_status === 'Not Started').length
        };
    };

    // Edit Interview
    const editInterview = (interview) => {
        navigate("/AddInterview", {
            state: { interviewToEdit: interview }
        });
    };

    // Delete Interview
    const deleteInterview = async (interviewId) => {
        if (window.confirm("Are you sure you want to delete this interview? This will also delete all associated questions and applicants.")) {
            try {
                // Delete all questions associated with this interview
                const interviewQuestions = questions.filter(q => q.interview_id === interviewId);
                for (const question of interviewQuestions) {
                    await apiRequest(`/question?id=eq.${question.id}`, 'DELETE');
                }

                // Delete all applicants associated with this interview
                const interviewApplicants = applicants.filter(a => a.interview_id === interviewId);
                for (const applicant of interviewApplicants) {
                    await apiRequest(`/applicant?id=eq.${applicant.id}`, 'DELETE');
                }

                // Delete the interview 
                await apiRequest(`/interview?id=eq.${interviewId}`, 'DELETE');
                
                // Update state immediately (optimistic update)
                setInterviews(prev => prev.filter(interview => interview.id !== interviewId));
                setQuestions(prev => prev.filter(q => q.interview_id !== interviewId));
                setApplicants(prev => prev.filter(a => a.interview_id !== interviewId));
                
            } catch (err) {
                console.error("Failed to delete interview:", err);
                alert(`Failed to delete interview: ${err.message}. Please try again.`);
            }
        }
    };

    //Shows the loading spinner thing
    if (loading) {
        return (
            <div className="container">
                <div className="loading-container">
                    <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                </div>
            </div>
        );
    }

    // ---------------- UI ----------------
    return (
        <div className="container">
            {/* Header */}
            <div className="header">
                <h1>Interviews ({filteredInterviews.length})</h1>
                <AddButton label="Add Interview" onClick={goToAddInterview} />
            </div>

            {/* Filter Section */}
            <div className="filter-section">
                <select 
                    className="filter-dropdown"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                >
                    <option value="All Status">All Status</option>
                    <option value="Published">Published</option>
                    <option value="Draft">Draft</option>
                </select>
            </div>

            {/* Interview Cards */}
            <div className="interview-cards">
                {filteredInterviews.length > 0 ? (
                    filteredInterviews.map((interview) => {
                        const questionCount = getQuestionCount(interview.id);
                        const applicantCount = getApplicantCount(interview.id);
                        const statusCounts = getApplicantStatusCounts(interview.id);
                        
                        return (
                            <div key={interview.id} className="interview-card">
                                {/* Interview Header */}
                                <div className="interview-header">
                                    <div className="interview-title-section">
                                        <div className="interview-title">
                                            {interview.title}
                                            <span className={`badge ${
                                                interview.status === 'Published' ? 'bg-success' :
                                                interview.status === 'Draft' ? 'bg-warning text-dark' : 'bg-secondary'
                                            }`}>
                                                {interview.status.toLowerCase()}
                                            </span>
                                        </div>
                                        <div className="d-flex justify-content-end gap-2 mt-auto">
                                            <Edit3
                                            size={18}
                                            className="text-primary"
                                            style={{ cursor: "pointer" }}
                                            onClick={() => editInterview(interview)}
                                            title="Edit applicant"
                                            />
                                            <Trash2
                                            size={18}
                                            className="text-danger ms-2"
                                            style={{ cursor: "pointer" }}
                                            onClick={() => deleteInterview(interview.id)}
                                            title="Delete applicant"
                                            />
                                        </div>
                                        <div className="job-role">{interview.job_role}</div>
                                        <div className="description">{interview.description}</div> 
                                    </div>
                                </div>

                                {/* Progress Cards */}
                                {applicantCount > 0 && (
                                    <div className="progress-cards">
                                        <div className="progress-card completed">
                                            <div className="progress-number">{statusCounts.completed}</div>
                                            <div className="progress-label">Completed</div>
                                        </div>
                                        <div className="progress-card not-started">
                                            <div className="progress-number">{statusCounts.notStarted}</div>
                                            <div className="progress-label">Not Started</div>
                                        </div>
                                    </div>
                                )}

                                {/* Action Buttons */}
                                <div className="card-actions">
                                    <button 
                                        className="action-button"
                                        onClick={() => navigate("/Questions")}
                                    >
                                        <svg 
                                            className="button-icon" 
                                            viewBox="0 0 24 24" 
                                            fill="none" 
                                            stroke="currentColor" 
                                            strokeWidth="2" 
                                            strokeLinecap="round" 
                                            strokeLinejoin="round"
                                            >
                                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                            </svg>
                                        Questions ({questionCount})
                                    </button>
                                    <button 
                                        className="action-button"
                                        onClick={() => navigate("/Applicants")}
                                    >
                                        <svg className="button-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                            <circle cx="9" cy="7" r="4"></circle>
                                            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                                            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                                        </svg>
                                        Applicants ({applicantCount})
                                    </button>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="col-12">
                        <div className="text-center py-5">
                        <h5>No interviews found</h5>
                        <p className="text-muted">Get started by adding your first interview.</p>
                        <button className="btn btn-primary" onClick={goToAddInterview}>
                            Add Your First Interview
                        </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Interviews;