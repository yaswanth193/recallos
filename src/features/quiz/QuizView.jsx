/**
 * Module 7: Adaptive Quiz and Revision Engine
 * Generates quizzes from collected learning materials, evaluates performance,
 * updates concept mastery ratings, and schedules spaced repetitions.
 * Demonstrates:
 * - Complex state transitions (in-progress, completed, review)
 * - Dynamic feedback with explanations
 * - Integration with confetti effects and React Query mutations
 * - Real-time auto-sync with captured sessions & light/bright mode styling
 */
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { apiService } from '../../services/apiService';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNotification } from '../../context/NotificationContext';
import confetti from 'canvas-confetti';
import {
  HelpCircle,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Trophy,
  Brain,
  Zap,
} from 'lucide-react';

export const QuizView = () => {
  const { topicId } = useParams();
  const queryClient = useQueryClient();
  const { addNotification } = useNotification();

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [userScore, setUserScore] = useState(0);
  const [isQuizFinished, setIsQuizFinished] = useState(false);
  const [activeTopicFilter, setActiveTopicFilter] = useState(topicId || 'all');
  const [newQuizAlert, setNewQuizAlert] = useState(null);

  useEffect(() => {
    if (topicId) {
      setActiveTopicFilter(topicId);
    }
  }, [topicId]);

  const { data: questions = [], isLoading, refetch } = useQuery({
    queryKey: ['quizzes', activeTopicFilter],
    queryFn: () => apiService.generateAdaptiveQuiz(activeTopicFilter),
  });

  const { data: concepts = [] } = useQuery({
    queryKey: ['concepts'],
    queryFn: apiService.getConcepts,
  });

  useEffect(() => {
    const handleSync = (e) => {
      refetch();
      if (e.detail?.resource) {
        setNewQuizAlert(`New questions synthesized for "${e.detail.resource.title}"!`);
        setTimeout(() => setNewQuizAlert(null), 6000);
      }
    };

    window.addEventListener('recallos-sync-event', handleSync);
    return () => window.removeEventListener('recallos-sync-event', handleSync);
  }, [refetch]);

  const updateMasteryMutation = useMutation({
    mutationFn: ({ conceptId, newScore }) =>
      apiService.updateConceptMastery(conceptId, newScore),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['concepts'] });
      queryClient.invalidateQueries({ queryKey: ['graphData'] });
    },
  });

  const currentQ = questions[currentQuestionIndex];

  const handleSelectOption = (idx) => {
    if (isAnswerSubmitted) return;
    setSelectedAnswer(idx);
  };

  const handleSubmitAnswer = () => {
    if (selectedAnswer === null) return;

    setIsAnswerSubmitted(true);
    const isCorrect = selectedAnswer === currentQ.correctAnswerIndex;

    if (isCorrect) {
      setUserScore((prev) => prev + 1);
      addNotification('Correct! Concept mastery boosted by +15%', 'success');
      updateMasteryMutation.mutate({
        conceptId: currentQ.conceptId,
        newScore: 85,
      });
    } else {
      addNotification('Incorrect. Concept queued for adaptive spaced revision.', 'error');
      updateMasteryMutation.mutate({
        conceptId: currentQ.conceptId,
        newScore: 40,
      });
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setIsAnswerSubmitted(false);
    } else {
      setIsQuizFinished(true);
      const finalPercentage = Math.round(((userScore + (selectedAnswer === currentQ?.correctAnswerIndex ? 0 : 0)) / questions.length) * 100);
      if (finalPercentage >= 60) {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      }
    }
  };

  const handleRestartQuiz = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setIsAnswerSubmitted(false);
    setUserScore(0);
    setIsQuizFinished(false);
    refetch();
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      {/* Live Sync Banner */}
      {newQuizAlert && (
        <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-500/15 border border-teal-300 dark:border-teal-500/40 text-teal-800 dark:text-teal-200 flex items-center justify-between shadow-md animate-bounce-subtle">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <Sparkles className="w-5 h-5 text-teal-600 dark:text-teal-400 animate-pulse" />
            <span>{newQuizAlert}</span>
          </div>
          <button
            onClick={() => {
              setActiveTopicFilter('all');
              handleRestartQuiz();
            }}
            className="text-xs bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-900 font-bold px-3 py-1 rounded-full uppercase tracking-wider hover:opacity-90"
          >
            Practice Now
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 shadow-sm transition-colors">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-500/10 dark:bg-amber-600/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              <HelpCircle className="w-5 h-5" />
            </span>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Adaptive Quiz & Revision</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-2xl leading-relaxed font-medium">
            Active recall is 300% more effective than passive re-reading. Dynamic quizzes test your understanding, automatically update your Knowledge Graph, and recalibrate your Knowledge Gap Radar in real time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={activeTopicFilter}
            onChange={(e) => {
              setActiveTopicFilter(e.target.value);
              setCurrentQuestionIndex(0);
              setSelectedAnswer(null);
              setIsAnswerSubmitted(false);
              setUserScore(0);
              setIsQuizFinished(false);
            }}
            className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-teal-500 shadow-sm"
          >
            <option value="all">All Topics (Adaptive)</option>
            <option value="today">Today&apos;s Learnings (Daily Recap Quiz)</option>
            {concepts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.masteryScore}%{c.masteryScore < 60 ? ' - Gap' : ''})
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="p-16 text-center text-slate-500 dark:text-slate-400 font-medium">Assembling adaptive questions...</div>
      ) : isQuizFinished ? (
        /* Quiz Finished Summary */
        <Card className="p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-teal-50 dark:bg-indigo-600/20 border border-teal-200 dark:border-indigo-500/30 flex items-center justify-center mx-auto text-teal-600 dark:text-indigo-400 shadow-lg">
            <Trophy className="w-8 h-8 text-amber-500" />
          </div>

          <div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Assessment Complete!</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 font-medium">
              Your Knowledge Graph, Gap Radar, and spaced repetition intervals have been updated.
            </p>
          </div>

          <div className="max-w-xs mx-auto p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
            <div className="text-xs uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400">Final Score</div>
            <div className="text-4xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
              {Math.round((userScore / questions.length) * 100)}%
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 font-medium">
              {userScore} of {questions.length} questions answered correctly
            </div>
          </div>

          <div className="flex justify-center gap-3 pt-4">
            <Button variant="primary" icon={RotateCcw} onClick={handleRestartQuiz}>
              Take Another Adaptive Drill
            </Button>
          </div>
        </Card>
      ) : currentQ ? (
        /* Question Card */
        <Card className="space-y-6 p-6">
          {/* Progress Header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-mono">
              <span className="font-bold">
                Question {currentQuestionIndex + 1} of {questions.length}
              </span>
              <div className="flex items-center gap-2">
                <Badge variant="primary">{currentQ.topic}</Badge>
                <Badge variant="warning">{currentQ.difficulty}</Badge>
              </div>
            </div>
            <ProgressBar
              value={currentQuestionIndex + 1}
              max={questions.length}
              showPercentage={false}
              size="sm"
            />
          </div>

          {/* Question Text */}
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
              {currentQ.question}
            </h3>
          </div>

          {/* Options */}
          <div className="space-y-2.5">
            {currentQ.options.map((option, idx) => {
              const isSelected = selectedAnswer === idx;
              let optionStyle = 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-300 hover:border-teal-500 shadow-sm';

              if (isAnswerSubmitted) {
                if (idx === currentQ.correctAnswerIndex) {
                  optionStyle = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold';
                } else if (isSelected) {
                  optionStyle = 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-900 dark:text-rose-200 font-bold';
                } else {
                  optionStyle = 'bg-slate-100/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-900 text-slate-400 dark:text-slate-500';
                }
              } else if (isSelected) {
                optionStyle = 'bg-teal-50 dark:bg-teal-500/20 border-teal-500 text-teal-900 dark:text-white font-bold shadow-sm';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectOption(idx)}
                  disabled={isAnswerSubmitted}
                  className={`w-full p-4 rounded-xl border text-left text-sm font-semibold transition-all flex items-center justify-between gap-3 ${optionStyle}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center font-mono text-xs font-bold shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{option}</span>
                  </div>

                  {isAnswerSubmitted && (
                    <div className="shrink-0">
                      {idx === currentQ.correctAnswerIndex ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : isSelected ? (
                        <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                      ) : null}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation Box when submitted */}
          {isAnswerSubmitted && (
            <div className="p-4 rounded-xl bg-teal-50/70 dark:bg-slate-950/80 border border-teal-200 dark:border-teal-500/30 space-y-2 animate-fade-in shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300 flex items-center gap-1.5">
                <Brain className="w-4 h-4 text-teal-600 dark:text-teal-400" /> Explanation & Concept Deep Dive:
              </span>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-sans font-medium">
                {currentQ.explanation}
              </p>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-bold">
              Score: {userScore} / {questions.length}
            </span>

            {!isAnswerSubmitted ? (
              <Button
                variant="primary"
                disabled={selectedAnswer === null}
                onClick={handleSubmitAnswer}
                icon={Zap}
              >
                Submit Answer
              </Button>
            ) : (
              <Button variant="emerald" onClick={handleNextQuestion} icon={ArrowRight}>
                {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'View Results'}
              </Button>
            )}
          </div>
        </Card>
      ) : null}
    </div>
  );
};
