/**
 * AI chat interface for retirement planning insights.
 * Allows users to ask questions about their plan and receive AI-generated advice.
 * Can propose life events that users can accept or reject.
 */

import { useState, useRef, useEffect } from 'react';
import { useGlobalPlan } from '../../store/GlobalPlanContext.jsx';
import { OWNER_PROFILE } from '../../data/accounts.js';
import { generateSystemPrompt } from '../../utils/chatSystemPrompt.js';
import { callAnthropicAPI } from '../../utils/anthropicAPI.js';

/**
 * @param {{
 *   projection: Array<{
 *     age: number,
 *     year: number,
 *     accessible: number,
 *     restricted: number,
 *     total: number,
 *     plannedSpend: number,
 *     ceiling: number,
 *     upside: number,
 *     healthStatus: 'green' | 'yellow' | 'red',
 *   }>,
 *   accessibleAtRetirement: number,
 *   restrictedAtRetirement: number,
 *   onAddLifeEvent: (event: {
 *     label: string,
 *     oneTimeCost: number,
 *     annualCost: number,
 *     startAge: number,
 *     endAge: number | null,
 *     category: string,
 *   }) => void,
 * }} props
 */
export default function AskYourPlan({ projection, accessibleAtRetirement, restrictedAtRetirement, onAddLifeEvent }) {
  const { globalPlan } = useGlobalPlan();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (isExpanded) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isExpanded]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      // Generate system prompt with current financial context
      const systemPrompt = generateSystemPrompt({
        globalPlan,
        projection,
        accessibleAtRetirement,
        restrictedAtRetirement,
        ownerProfile: OWNER_PROFILE,
      });

      // Call Anthropic API
      const response = await callAnthropicAPI({
        systemPrompt,
        messages: [...messages, { role: 'user', content: userMessage }],
      });

      // Check if response contains proposed events
      const proposedEvents = extractProposedEvents(response);

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: response,
          proposedEvents: proposedEvents.length > 0 ? proposedEvents : undefined,
        },
      ]);
    } catch (error) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: `Error: ${error.message}. Make sure VITE_ANTHROPIC_API_KEY is set in .env.local.`,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleAcceptEvent = (event, messageIndex) => {
    onAddLifeEvent(event);
    // Mark event as accepted in the message
    setMessages(prev => prev.map((msg, idx) => {
      if (idx === messageIndex && msg.proposedEvents) {
        return {
          ...msg,
          proposedEvents: msg.proposedEvents.map(e =>
            e === event ? { ...e, accepted: true } : e
          ),
        };
      }
      return msg;
    }));
  };

  const handleRejectEvent = (event, messageIndex) => {
    // Mark event as rejected in the message
    setMessages(prev => prev.map((msg, idx) => {
      if (idx === messageIndex && msg.proposedEvents) {
        return {
          ...msg,
          proposedEvents: msg.proposedEvents.map(e =>
            e === event ? { ...e, rejected: true } : e
          ),
        };
      }
      return msg;
    }));
  };

  if (!isExpanded) {
    return (
      <div className="bg-gradient-to-r from-violet-50 to-blue-50 rounded-2xl shadow-sm border border-violet-200 p-6">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-violet-500 flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900">Ask Your Plan</h3>
            <p className="text-sm text-gray-600 mt-1">
              Get AI-powered insights about your retirement strategy. Ask questions like "Can I afford a second home at 55?" or "What if I increase giving to $50k/year?"
            </p>
            <button
              onClick={() => setIsExpanded(true)}
              className="mt-3 px-4 py-2 bg-violet-600 text-white text-sm font-medium rounded-lg hover:bg-violet-700 transition-colors"
            >
              Start Conversation
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-violet-50 to-blue-50 border-b border-violet-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-violet-500 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900">Ask Your Plan</h3>
        </div>
        <button
          onClick={() => setIsExpanded(false)}
          className="text-gray-400 hover:text-gray-600"
          aria-label="Minimize chat"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Messages */}
      <div className="h-96 overflow-y-auto p-6 space-y-4 bg-gray-50">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 text-sm mt-20">
            <p className="font-medium">No messages yet.</p>
            <p className="mt-1">Ask a question about your retirement plan to get started.</p>
            <div className="mt-6 space-y-2">
              <p className="text-xs font-semibold text-gray-700">Example questions:</p>
              <button
                onClick={() => setInput("Can I afford a second home at age 55?")}
                className="block mx-auto px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-700 hover:bg-gray-50"
              >
                Can I afford a second home at age 55?
              </button>
              <button
                onClick={() => setInput("What happens if I increase my annual giving to $50k?")}
                className="block mx-auto px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-700 hover:bg-gray-50"
              >
                What happens if I increase my annual giving to $50k?
              </button>
            </div>
          </div>
        )}

        {messages.map((message, idx) => (
          <div
            key={idx}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                message.role === 'user'
                  ? 'bg-violet-600 text-white'
                  : message.isError
                  ? 'bg-red-50 text-red-800 border border-red-200'
                  : 'bg-white text-gray-900 border border-gray-200'
              }`}
            >
              <div className="text-sm whitespace-pre-wrap">{message.content}</div>

              {/* Proposed Events */}
              {message.proposedEvents && message.proposedEvents.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-200 space-y-2">
                  <p className="text-xs font-semibold text-gray-700">Proposed Life Events:</p>
                  {message.proposedEvents.map((event, eventIdx) => (
                    <ProposedEventCard
                      key={eventIdx}
                      event={event}
                      onAccept={() => handleAcceptEvent(event, idx)}
                      onReject={() => handleRejectEvent(event, idx)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-4 bg-white">
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about your retirement plan..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
            rows={2}
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="px-6 py-2 bg-violet-600 text-white font-medium rounded-lg hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}

/**
 * Extract PROPOSED_EVENT JSON blocks from assistant response.
 * @param {string} response
 * @returns {Array<{label: string, oneTimeCost: number, annualCost: number, startAge: number, endAge: number | null, category: string}>}
 */
function extractProposedEvents(response) {
  const events = [];
  const regex = /PROPOSED_EVENT:\s*(\{[^}]+\})/g;
  let match;

  while ((match = regex.exec(response)) !== null) {
    try {
      const event = JSON.parse(match[1]);
      events.push(event);
    } catch (e) {
      console.error('Failed to parse proposed event:', match[1], e);
    }
  }

  return events;
}

/**
 * Card component for proposed life events with accept/reject buttons.
 */
function ProposedEventCard({ event, onAccept, onReject }) {
  const { label, oneTimeCost, annualCost, startAge, endAge, category, accepted, rejected } = event;

  return (
    <div className="bg-violet-50 border border-violet-200 rounded-lg p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-900">{label}</p>
          <div className="text-xs text-gray-600 mt-1 space-y-0.5">
            {oneTimeCost > 0 && <p>One-time: ${oneTimeCost.toLocaleString()}</p>}
            {annualCost > 0 && <p>Annual: ${annualCost.toLocaleString()}</p>}
            <p>
              Age {startAge}{endAge !== null ? `–${endAge}` : '+'}
              {' · '}
              {category}
            </p>
          </div>
        </div>

        {!accepted && !rejected && (
          <div className="flex gap-1">
            <button
              onClick={onAccept}
              className="px-2 py-1 bg-emerald-600 text-white text-xs font-medium rounded hover:bg-emerald-700"
              title="Add to plan"
            >
              Add
            </button>
            <button
              onClick={onReject}
              className="px-2 py-1 bg-gray-300 text-gray-700 text-xs font-medium rounded hover:bg-gray-400"
              title="Dismiss"
            >
              Dismiss
            </button>
          </div>
        )}

        {accepted && (
          <div className="px-2 py-1 bg-emerald-100 text-emerald-800 text-xs font-medium rounded">
            ✓ Added
          </div>
        )}

        {rejected && (
          <div className="px-2 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded">
            Dismissed
          </div>
        )}
      </div>
    </div>
  );
}
