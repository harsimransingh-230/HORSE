import { useState } from 'react';
import { Bot, BookOpen, Send, ShieldAlert, Sparkles } from 'lucide-react';
import { api, getErrorMessage } from '../api';

const suggestions = ['What should I include in a daily horse health check?', 'How can I plan a forage-first feeding routine?', 'What are common signs that I should call an equine vet?'];

export default function Assistant() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const ask = async (value = question) => {
    const text = value.trim();
    if (!text || loading) return;
    setMessages((old) => [...old, { role: 'user', content: text }]);
    setQuestion(''); setLoading(true); setError('');
    try {
      const { data } = await api.post('/assistant/ask', { question: text });
      setMessages((old) => [...old, { role: 'assistant', content: data.answer, sources: data.sources || [] }]);
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };
  return <div className="page-content">
    <section className="page-intro"><div><span className="eyebrow">LANGCHAIN · RETRIEVAL-AUGMENTED GENERATION</span><h1>Horse care assistant</h1><p>Ask general care questions grounded in the Horse Haven reference library.</p></div><div className="assistant-mark"><Sparkles size={20}/><span>RAG ENABLED</span></div></section>
    <div className="assistant-layout">
      <section className="panel assistant-chat"><div className="assistant-chat-head"><div className="assistant-bot-icon"><Bot size={19}/></div><div><strong>Horse Haven Assistant</strong><span>General horse-care education · Not a veterinarian</span></div><span className="assistant-online"/></div>
        <div className="assistant-messages">{messages.length ? messages.map((message, index) => <article className={`assistant-message ${message.role}`} key={index}><div className="message-avatar">{message.role === 'assistant' ? <Bot size={15}/> : 'You'}</div><div className="message-body"><p>{message.content}</p>{message.sources?.length > 0 && <div className="source-list"><strong><BookOpen size={13}/> Retrieved references</strong>{message.sources.map((source) => <span key={`${source.title}-${source.topic}`}>{source.title}</span>)}</div>}</div></article>) : <div className="assistant-welcome"><div className="assistant-welcome-icon"><Sparkles size={22}/></div><h2>A thoughtful place to start.</h2><p>Ask about feeding routines, everyday observation, hoof care, stable safety or training basics.</p><div className="suggestion-list">{suggestions.map((item) => <button key={item} onClick={() => ask(item)}>{item}<Send size={13}/></button>)}</div></div>}{loading && <div className="assistant-thinking"><span className="loader small-loader"/>Retrieving reference notes and drafting a response...</div>}</div>
        {error && <div className="notice error-notice assistant-error">{error}</div>}
        <form className="assistant-input-row" onSubmit={(event) => { event.preventDefault(); ask(); }}><textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask a general horse-care question..." rows="2" maxLength="1000"/><button className="button button-primary" disabled={loading || !question.trim()}><Send size={16}/> Ask</button></form>
      </section>
      <aside className="assistant-side"><article className="panel assistant-side-card"><div className="assistant-side-icon"><BookOpen size={18}/></div><h3>How the assistant works</h3><p>Your question is converted into an embedding, relevant care notes are retrieved from a vector store, and a language model writes a context-grounded answer.</p><div className="rag-steps"><span>1 · Embed question</span><span>2 · Retrieve references</span><span>3 · Generate answer</span></div></article><article className="assistant-safety"><ShieldAlert size={18}/><strong>Safety first</strong><p>This tool does not diagnose, prescribe medicine or calculate doses. For symptoms, sudden behaviour changes or emergencies, contact an equine veterinarian.</p></article></aside>
    </div>
  </div>;
}
