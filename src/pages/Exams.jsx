
import React, { useEffect, useState } from 'react';
import {
  ClipboardList, Plus, RefreshCw, Search, Clock, BookOpen,
  Trash2, Pencil, X, CheckCircle, AlertCircle, Save, Copy, ArrowRight
} from 'lucide-react';

import Brand from '../components/Brand';
import { supabase } from '../services/supabase';

const emptyExam = {
  title: '',
  subject: '',
  duration_minutes: 30,
  instructions: '',
  status: 'draft',
};

const newQuestion = () => ({
  question_text: '',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_answer: 'A',
  marks: 1,
});

const createAccessCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)))
    .map((value) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[value % 32])
    .join('');

export default function Exams() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingExamId, setEditingExamId] = useState(null);
  const [examForm, setExamForm] = useState(emptyExam);
  const [questionForms, setQuestionForms] = useState([newQuestion()]);
  const [createdExam, setCreatedExam] = useState(null);
  const [codeCopied, setCodeCopied] = useState(false);

  async function loadExams() {
    setLoading(true);
    setError('');

    const { data, error } = await supabase
      .from('exams')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) setError(error.message);
    else setExams(data || []);

    setLoading(false);
  }

  useEffect(() => {
    loadExams();
  }, []);

  function openCreateExam() {
    setEditingExamId(null);
    setExamForm(emptyExam);
    setQuestionForms([newQuestion()]);
    setError('');
    setMessage('');
    setShowForm(true);
  }

  async function openEditExam(exam) {
    setError('');
    setMessage('');

    const { data, error } = await supabase
      .from('exam_questions')
      .select('*')
      .eq('exam_id', exam.id)
      .order('question_order', { ascending: true });

    if (error) {
      setError(error.message);
      return;
    }

    setEditingExamId(exam.id);

    setExamForm({
      title: exam.title || '',
      subject: exam.subject || '',
      duration_minutes: exam.duration_minutes || 30,
      instructions: exam.instructions || '',
      status: exam.status || 'draft',
    });

    setQuestionForms(
      data?.length
        ? data.map((question) => {
            const options = Array.isArray(question.options)
              ? question.options
              : [];

            return {
              id: question.id,
              question_text: question.question_text || '',
              option_a: options[0] || '',
              option_b: options[1] || '',
              option_c: options[2] || '',
              option_d: options[3] || '',
              correct_answer: question.correct_answer || 'A',
              marks: question.marks || 1,
            };
          })
        : [newQuestion()]
    );

    setShowForm(true);
  }

  function updateQuestion(index, field, value) {
    setQuestionForms((previous) =>
      previous.map((question, i) =>
        i === index
          ? { ...question, [field]: value }
          : question
      )
    );
  }

  function addQuestion() {
    setQuestionForms((previous) => [
      ...previous,
      newQuestion(),
    ]);
  }

  function removeQuestion(index) {
    setQuestionForms((previous) =>
      previous.length === 1
        ? previous
        : previous.filter((_, i) => i !== index)
    );
  }

  async function saveExam(e) {
    e.preventDefault();

    setSaving(true);
    setError('');
    setMessage('');

    const examData = {
      title: examForm.title.trim(),
      subject: examForm.subject.trim(),
      duration_minutes: Number(examForm.duration_minutes),
      instructions: examForm.instructions.trim(),
      status: examForm.status,
    };

    if (
      !examData.title ||
      !examData.subject ||
      !Number.isInteger(examData.duration_minutes) ||
      examData.duration_minutes < 1
    ) {
      setError('Enter an examination title, subject and valid duration.');
      setSaving(false);
      return;
    }

    for (let i = 0; i < questionForms.length; i++) {
      const q = questionForms[i];

      const options = [
        q.option_a.trim(),
        q.option_b.trim(),
        q.option_c.trim(),
        q.option_d.trim(),
      ];

      if (
        !q.question_text.trim() ||
        options.some((option) => !option) ||
        !['A', 'B', 'C', 'D'].includes(q.correct_answer) ||
        !Number.isFinite(Number(q.marks)) ||
        Number(q.marks) <= 0
      ) {
        setError(
          `Please complete Question ${i + 1}, all four options, its correct answer and marks.`
        );
        setSaving(false);
        return;
      }
    }

    let examId = editingExamId;
    let newAccessCode = '';

    // Save examination details
    if (editingExamId) {
      const { error } = await supabase
        .from('exams')
        .update(examData)
        .eq('id', editingExamId);

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }
    } else {
      const { data: userData } = await supabase.auth.getUser();
      newAccessCode = createAccessCode();

      const { data, error } = await supabase
        .from('exams')
        .insert({
          ...examData,
          access_code: newAccessCode,
          created_by: userData.user?.id,
        })
        .select('id')
        .single();

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }

      examId = data.id;
    }

    // Find questions that were removed during editing.
    let removedIds = [];

    if (editingExamId) {
      const { data: existingQuestions, error } = await supabase
        .from('exam_questions')
        .select('id')
        .eq('exam_id', examId);

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }

      const retainedIds = questionForms
        .filter((q) => q.id)
        .map((q) => q.id);

      removedIds = (existingQuestions || [])
        .map((q) => q.id)
        .filter((id) => !retainedIds.includes(id));
    }

    
    const questionData = questionForms.map((q, index) => ({
  id: q.id || crypto.randomUUID(),
  exam_id: examId,
  question_text: q.question_text.trim(),
  options: [
    q.option_a.trim(),
    q.option_b.trim(),
    q.option_c.trim(),
    q.option_d.trim(),
  ],
  correct_answer: q.correct_answer,
  marks: Number(q.marks),
  question_order: index + 1,
}));

    
    const { error: questionError } = await supabase
      .from('exam_questions')
      .upsert(questionData);

    if (questionError) {
      setError(
        `The examination was saved, but its questions could not be saved: ${questionError.message}`
      );
      setSaving(false);
      return;
    }

    // Delete only questions deliberately removed from the form.
    if (removedIds.length > 0) {
      const { error: deleteError } = await supabase
        .from('exam_questions')
        .delete()
        .in('id', removedIds);

      if (deleteError) {
        setError(
          `The examination and questions were saved, but some removed questions could not be deleted: ${deleteError.message}`
        );
        setSaving(false);
        return;
      }
    }

    setShowForm(false);
    setEditingExamId(null);
    setExamForm(emptyExam);
    setQuestionForms([newQuestion()]);

    setMessage(
      editingExamId
        ? 'Examination and questions updated successfully.'
        : `Examination saved. Share this student access code: ${newAccessCode}`
    );

    await loadExams();
    setSaving(false);
    if (!editingExamId) {
      setCreatedExam({
        title: examData.title,
        subject: examData.subject,
        accessCode: newAccessCode,
        status: examData.status,
      });
      setCodeCopied(false);
    }
  }

  async function copyAccessCode() {
    if (!createdExam?.accessCode) return;
    try {
      await navigator.clipboard.writeText(createdExam.accessCode);
      setCodeCopied(true);
    } catch {
      setError('Could not copy automatically. Press and hold the code to copy it.');
    }
  }

  async function deleteExam(exam) {
    if (!window.confirm(`Delete "${exam.title}" and all its questions?`)) {
      return;
    }

    setError('');
    setMessage('');

    const { error } = await supabase
      .from('exams')
      .delete()
      .eq('id', exam.id);

    if (error) {
      setError(error.message);
    } else {
      setMessage('Examination deleted successfully.');
      await loadExams();
    }
  }

  async function changeExamStatus(exam, status) {
    const { error } = await supabase
      .from('exams')
      .update({ status })
      .eq('id', exam.id);

    if (error) {
      setError(error.message);
    } else {
      setMessage('Examination status updated.');
      await loadExams();
    }
  }

  const filteredExams = exams.filter((exam) => {
    const query = search.toLowerCase();

    return (
      exam.title?.toLowerCase().includes(query) ||
      exam.subject?.toLowerCase().includes(query)
    );
  });

  const publishedCount = exams.filter(
    (e) => e.status === 'published'
  ).length;

  const draftCount = exams.filter(
    (e) => e.status === 'draft'
  ).length;

  return (
    <div className="exams-page">
      <header className="exams-topbar">
        <Brand />
        <a href="/admin" className="exams-back">
          Back to dashboard
        </a>
      </header>

      {createdExam ? (
        <main className="exam-code-success-page">
          <section className="exam-code-success-card">
            <span className="exam-code-success-icon"><CheckCircle size={27} /></span>
            <span className="exams-eyebrow">EXAMINATION CREATED</span>
            <h1>Your exam is ready</h1>
            <p className="exam-code-success-description">
              Share this access code with students. They can enter it in the student portal to find this examination.
            </p>

            <div className="exam-code-exam-summary">
              <strong>{createdExam.title}</strong>
              <span>{createdExam.subject}</span>
            </div>

            <div className="exam-code-copy-label">STUDENT ACCESS CODE</div>
            <div className="exam-code-copy-value" aria-label={`Access code ${createdExam.accessCode}`}>
              {createdExam.accessCode}
            </div>
            <button type="button" className="exam-code-copy-button" onClick={copyAccessCode}>
              <Copy size={17} /> {codeCopied ? 'Copied to clipboard' : 'Copy code'}
            </button>

            {createdExam.status !== 'published' && (
              <p className="exam-code-draft-note">
                This examination is a draft. Publish it from the exam list before students can use the code.
              </p>
            )}

            <button type="button" className="exam-code-finish-button" onClick={() => setCreatedExam(null)}>
              Finish and return to exams <ArrowRight size={17} />
            </button>
          </section>
        </main>
      ) : (
      <main className="exams-container">
        <div className="exams-heading">
          <div className="exams-heading-icon">
            <ClipboardList size={29} />
          </div>

          <div>
            <span className="exams-eyebrow">
              ASSESSMENT MANAGEMENT
            </span>
            <h1>Examinations</h1>
            <p>
              Create examinations and add all objective questions before saving.
            </p>
          </div>
        </div>

        {error && (
          <div className="exams-alert exams-error">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {message && (
          <div className="exams-alert exams-success">
            <CheckCircle size={18} />
            {message}
          </div>
        )}

        <div className="exams-stats">
          <div className="exams-stat-card">
            <div className="exams-stat-icon">
              <BookOpen size={23} />
            </div>
            <div>
              <strong>{exams.length}</strong>
              <span>Total examinations</span>
            </div>
          </div>

          <div className="exams-stat-card">
            <div className="exams-stat-icon exams-yellow">
              <CheckCircle size={23} />
            </div>
            <div>
              <strong>{publishedCount}</strong>
              <span>Published</span>
            </div>
          </div>

          <div className="exams-stat-card">
            <div className="exams-stat-icon exams-grey">
              <Pencil size={23} />
            </div>
            <div>
              <strong>{draftCount}</strong>
              <span>Draft examinations</span>
            </div>
          </div>
        </div>

        <section className="exams-records">
          <div className="exams-records-heading">
            <div>
              <h2>All examinations</h2>
              <p>Manage your assessment collection.</p>
            </div>

            <button
              className="exams-create-button"
              onClick={openCreateExam}
            >
              <Plus size={18} />
              Create examination
            </button>
          </div>

          <div className="exams-toolbar">
            <div className="exams-search-wrap">
              <Search size={18} />
              <input
                placeholder="Search by title or subject..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <button
              className="exams-refresh"
              onClick={loadExams}
              disabled={loading}
            >
              <RefreshCw size={17} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="exams-empty">
              Loading examinations...
            </div>
          ) : filteredExams.length === 0 ? (
            <div className="exams-empty">
              <ClipboardList size={42} />
              <h3>No examinations found</h3>
              <p>
                {search
                  ? 'Try another search.'
                  : 'Create your first examination.'}
              </p>
            </div>
          ) : (
            <div className="exams-table-wrap">
              <table className="exams-table">
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Subject</th>
                    <th>Student code</th>
                    <th>Duration</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredExams.map((exam) => (
                    <tr key={exam.id}>
                      <td data-label="Examination">
                        <strong>{exam.title}</strong>
                      </td>

                      <td data-label="Subject">{exam.subject}</td>

                      <td data-label="Student code">
                        {exam.access_code
                          ? <span className="exam-access-code">{exam.access_code}</span>
                          : <span className="muted">Run access-code migration</span>}
                      </td>

                      <td data-label="Duration">
                        <span className="exams-duration">
                          <Clock size={15} />
                          {exam.duration_minutes} mins
                        </span>
                      </td>

                      <td data-label="Status">
                        <span className={`exams-status ${exam.status}`}>
                          {exam.status}
                        </span>
                      </td>

                      <td data-label="Actions">
                        <div className="exams-actions">
                          <button
                            className="exams-edit"
                            title="Edit examination and questions"
                            onClick={() => openEditExam(exam)}
                          >
                            <Pencil size={16} />
                          </button>

                          <select
                            value={exam.status}
                            onChange={(e) =>
                              changeExamStatus(exam, e.target.value)
                            }
                          >
                            <option value="draft">Draft</option>
                            <option value="published">Published</option>
                            <option value="closed">Closed</option>
                          </select>

                          <button
                            className="exams-delete"
                            title="Delete examination"
                            onClick={() => deleteExam(exam)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
      )}

      {showForm && (
        <div className="exams-modal-backdrop">
          <form
            className="exams-modal combined-exam-modal"
            onSubmit={saveExam}
          >
            <div className="exams-modal-heading">
              <div>
                <span className="exams-eyebrow">
                  EXAMINATION SETUP
                </span>

                <h2>
                  {editingExamId
                    ? 'Edit examination'
                    : 'Create examination'}
                </h2>

                <p>
                  Enter the examination details and add its questions below.
                </p>
              </div>

              <button
                type="button"
                className="exams-close"
                onClick={() => setShowForm(false)}
              >
                <X size={21} />
              </button>
            </div>

            <div className="combined-exam-details">
              <label>
                Examination title
                <input
                  required
                  value={examForm.title}
                  onChange={(e) =>
                    setExamForm({
                      ...examForm,
                      title: e.target.value,
                    })
                  }
                  placeholder="e.g. First Term Assessment"
                />
              </label>

              <label>
                Subject
                <input
                  required
                  value={examForm.subject}
                  onChange={(e) =>
                    setExamForm({
                      ...examForm,
                      subject: e.target.value,
                    })
                  }
                  placeholder="e.g. Mathematics"
                />
              </label>

              <div className="question-form-row">
                <label>
                  Duration (minutes)
                  <input
                    type="number"
                    min="1"
                    required
                    value={examForm.duration_minutes}
                    onChange={(e) =>
                      setExamForm({
                        ...examForm,
                        duration_minutes: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Examination status
                  <select
                    value={examForm.status}
                    onChange={(e) =>
                      setExamForm({
                        ...examForm,
                        status: e.target.value,
                      })
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="closed">Closed</option>
                  </select>
                </label>
              </div>

              <label>
                Instructions
                <textarea
                  rows="3"
                  value={examForm.instructions}
                  onChange={(e) =>
                    setExamForm({
                      ...examForm,
                      instructions: e.target.value,
                    })
                  }
                  placeholder="Enter instructions for students..."
                />
              </label>
            </div>

            <div className="combined-questions-heading">
              <div>
                <span className="exams-eyebrow">
                  QUESTION BUILDER
                </span>

                <h3>
                  Objective questions ({questionForms.length})
                </h3>

                <p>
                  Each question must have four options and one correct answer.
                </p>
              </div>

            </div>

            {questionForms.map((question, index) => (
              <section
                className="combined-question-card"
                key={question.id || index}
              >
                <div className="combined-question-title">
                  <h3>Question {index + 1}</h3>

                  {questionForms.length > 1 && (
                    <button
                      type="button"
                      className="question-delete"
                      onClick={() => removeQuestion(index)}
                    >
                      <Trash2 size={15} />
                      Remove
                    </button>
                  )}
                </div>

                <label>
                  Question text
                  <textarea
                    required
                    rows="3"
                    value={question.question_text}
                    onChange={(e) =>
                      updateQuestion(
                        index,
                        'question_text',
                        e.target.value
                      )
                    }
                    placeholder="Type your question here..."
                  />
                </label>

                <div className="combined-options-grid">
                  {['A', 'B', 'C', 'D'].map((letter) => (
                    <label key={letter}>
                      Option {letter}
                      <input
                        required
                        value={question[`option_${letter.toLowerCase()}`]}
                        onChange={(e) =>
                          updateQuestion(
                            index,
                            `option_${letter.toLowerCase()}`,
                            e.target.value
                          )
                        }
                        placeholder={`Enter option ${letter}`}
                      />
                    </label>
                  ))}
                </div>

                <div className="question-form-row">
                  <label>
                    Correct answer
                    <select
                      value={question.correct_answer}
                      onChange={(e) =>
                        updateQuestion(
                          index,
                          'correct_answer',
                          e.target.value
                        )
                      }
                    >
                      <option value="A">Option A</option>
                      <option value="B">Option B</option>
                      <option value="C">Option C</option>
                      <option value="D">Option D</option>
                    </select>
                  </label>

                  <label>
                    Marks
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={question.marks}
                      onChange={(e) =>
                        updateQuestion(
                          index,
                          'marks',
                          e.target.value
                        )
                      }
                    />
                  </label>
                </div>
              </section>
            ))}

            <div className="exams-modal-actions combined-exam-actions">
              <button
                type="button"
                className="exams-create-button"
                onClick={addQuestion}
                disabled={saving}
              >
                <Plus size={17} />
                Add another question
              </button>

              <button
                type="button"
                className="exams-cancel"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="exams-create-button"
                disabled={saving}
              >
                <Save size={17} />
                {saving ? 'Saving...' : 'Save examination'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
