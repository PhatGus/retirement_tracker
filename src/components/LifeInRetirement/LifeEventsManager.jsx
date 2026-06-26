/**
 * Life Events Manager — add, edit, and delete life events.
 * Pre-built templates: lake house, boat, travel, gifts, etc.
 */

import { useState } from 'react';
import { PRE_BUILT_EVENT_TYPES, createLifeEvent, calculateEventTotalCost } from '../../data/lifeEvents.js';
import { formatCurrency } from '../../utils/formatters.js';

/**
 * @param {{
 *   events: Array<{
 *     id: string,
 *     label: string,
 *     icon: string,
 *     oneTimeCost: number,
 *     annualCost: number,
 *     startAge: number,
 *     endAge: number | null,
 *     category: string,
 *   }>,
 *   onAdd: (event: object) => void,
 *   onUpdate: (eventId: string, updates: object) => void,
 *   onRemove: (eventId: string) => void,
 * }} props
 */
export default function LifeEventsManager({ events, onAdd, onUpdate, onRemove }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  const handleAddFromTemplate = (templateId) => {
    const newEvent = createLifeEvent(templateId);
    setEditingEvent(newEvent);
  };

  const handleSaveEvent = () => {
    if (!editingEvent) return;

    if (editingEvent.id.startsWith('event-')) {
      // New event (already has ID from createLifeEvent)
      onAdd(editingEvent);
    } else {
      // Existing event
      onUpdate(editingEvent.id, editingEvent);
    }

    setEditingEvent(null);
    setShowAddModal(false);
  };

  const handleCancel = () => {
    setEditingEvent(null);
    setShowAddModal(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">Life Events</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Add major purchases, trips, or recurring expenses
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg"
        >
          + Add Event
        </button>
      </div>

      {/* Event List */}
      {events.length === 0 ? (
        <div className="text-center py-8 text-gray-500 text-sm">
          No life events planned yet. Add one to see its impact on your retirement.
        </div>
      ) : (
        <div className="space-y-2">
          {events.map((event) => {
            const totalCost = calculateEventTotalCost(event, 50, 90);
            return (
              <div
                key={event.id}
                className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                <span className="text-2xl">{event.icon}</span>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{event.label}</p>
                  <p className="text-xs text-gray-500">
                    Age {event.startAge}
                    {event.endAge ? ` – ${event.endAge}` : ' (ongoing)'} ·
                    Total: {formatCurrency(totalCost)}
                  </p>
                </div>
                <button
                  onClick={() => setEditingEvent(event)}
                  className="px-3 py-1 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded"
                >
                  Edit
                </button>
                <button
                  onClick={() => onRemove(event.id)}
                  className="px-3 py-1 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded"
                >
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && !editingEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-2xl w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Life Event</h3>
            <p className="text-sm text-gray-500 mb-4">Choose a template to get started:</p>

            <div className="grid grid-cols-2 gap-3 mb-6">
              {PRE_BUILT_EVENT_TYPES.map((template) => (
                <button
                  key={template.id}
                  onClick={() => handleAddFromTemplate(template.id)}
                  className="flex items-start gap-3 p-4 border border-gray-200 rounded-lg hover:border-emerald-500 hover:bg-emerald-50 text-left transition-colors"
                >
                  <span className="text-3xl">{template.icon}</span>
                  <div>
                    <p className="font-medium text-gray-900">{template.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{template.description}</p>
                  </div>
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowAddModal(false)}
              className="w-full px-4 py-2 text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {editingEvent.id.startsWith('event-') ? 'Add' : 'Edit'} Event
            </h3>

            <div className="space-y-4 mb-6">
              {/* Label */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Event Name
                </label>
                <input
                  type="text"
                  value={editingEvent.label}
                  onChange={(e) => setEditingEvent({ ...editingEvent, label: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* One-time cost */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  One-Time Cost
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={editingEvent.oneTimeCost}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      oneTimeCost: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Annual cost */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Annual Cost (recurring)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={editingEvent.annualCost}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      annualCost: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Start Age */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Age
                </label>
                <input
                  type="number"
                  min={50}
                  max={90}
                  value={editingEvent.startAge}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      startAge: parseInt(e.target.value, 10) || 50,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* End Age */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Age (optional)
                </label>
                <input
                  type="number"
                  min={50}
                  max={90}
                  placeholder="Ongoing"
                  value={editingEvent.endAge ?? ''}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      endAge: e.target.value ? parseInt(e.target.value, 10) : null,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={handleSaveEvent}
                className="flex-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg"
              >
                Save
              </button>
              <button
                onClick={handleCancel}
                className="flex-1 px-4 py-2 text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
