import '../css/Home.css';
import interviewImage from '../images/interview.png'
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';


function Home() {
  const navigate = useNavigate();
  /*our goals carousell section*/
  const cards = [
    {
      id: 1,
      title: "Efficiency",
      description: "Streamline the hiring process for faster decision-making and reduced manual work"
    },
    {
      id: 2,
      title: "Transparent",
      description: "Provide clear insights for both employers and applicants throughout the recruitment process"
    },
    {
      id: 3,
      title: "Innovation",
      description: "Leverage GenAI to generate interview questions, provide feedback, and enhance decision-making."
    },
    {
      id: 4,
      title: "Adaptability",
      description: "Quickly adjust workflows and processes to meet the evolving hiring demands"
    },
    {
      id: 5,
      title: "Collaboration",
      description: "Enable teams to work together efficiently with a shared platform for interviews and feedback"
    }
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying] = useState(true);
  const [cardsPerView, setCardsPerView] = useState(3);
  const [isTransitioning, setIsTransitioning] = useState(true);

  // Create extended cards array for seamless looping
  const extendedCards = [...cards, ...cards.slice(0, cardsPerView)];

  // Update cards per view based on screen size
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setCardsPerView(1);
      } else if (window.innerWidth < 1024) {
        setCardsPerView(2);
      } else {
        setCardsPerView(3);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Auto-play functionality with smooth looping
  useEffect(() => {
    if (!isPlaying) return;
  
    const interval = setInterval(() => {
      setCurrentIndex((prev) => prev + 1);
    }, 3000);
  
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Handle seamless loop transition
  useEffect(() => {
    if (currentIndex === cards.length) {
      // When we reach the end, disable transition and jump back to start
      setTimeout(() => {
        setIsTransitioning(false);
        setCurrentIndex(0);
        // Re-enable transition after the jump
        setTimeout(() => {
          setIsTransitioning(true);
        }, 50);
      }, 500); // Wait for the transition to complete
    }
  }, [currentIndex, cards.length]);

  return (
    <>
      {/* Tagline Section */}
      <div className="tagline_container">
        <h1>STREAMLINE HIRING<br />ONE QUESTION AT A TIME</h1>
        <button 
        className="btn btn-primary mt-3"
        onClick = {() => {
          navigate("/Interviews");
        }}
        >
          GET STARTED NOW
        </button>
        <img src={interviewImage} alt="interview" width="600" />
      </div>

      {/* About Us Section */}
      <div className="about-container">
        <div className="container-content">
          <h2>ABOUT US</h2>
          <p>
            At <strong>[Your Software Name]</strong>, we are transforming the hiring process with a smart,
            AI-powered platform designed for both employers and candidates.
            Our software allows employers to easily create and manage interviews, questions,
            and applicants, track progress in real-time, and generate actionable insights with AI.
            For applicants, it provides a guided, seamless interview experience with secure answer recording and transcription,
            ensuring clarity and professionalism. By combining advanced GenAI features with intuitive design,
            we aim to make hiring transparent, efficient, and data-driven, empowering organizations to make smarter decisions while offering candidates a fair and supportive experience.
          </p>
        </div>
      </div>

      {/* Our Goals Section */}
      <div className="goals-container">
        <h2>OUR GOALS</h2>
        <div className="carousel-container">
          
          <div className="carousel-wrapper">
            <div
              className="goals-cards-carousel"
              style={{
                transform: `translateX(-${currentIndex * (100 / cardsPerView)}%)`,
                width: `${extendedCards.length * (100 / cardsPerView)}%`,
                transition: isTransitioning ? 'transform 0.5s ease-in-out' : 'none'
              }}
            >
              {extendedCards.map((card, index) => (
                <div
                  key={`${card.id}-${index}`}
                  className="goal-card"
                  style={{ flex: `0 0 ${100 / cardsPerView}%` }}
                >
                  <h3 className="goal-card-title">{card.title}</h3>
                  <p className="goal-card-description">{card.description}</p>
                </div>
              ))}
            </div>
          </div>
  
        </div>
      </div>
    </>
  )
}

export default Home;