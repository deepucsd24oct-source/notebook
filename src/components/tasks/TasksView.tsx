import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Flag,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import { PriorityLevel, Subtask, Task } from '../../types';
import { useNotebook } from '../../context/NotebookContext';
import { formatDisplayDate, safeId, todayISO } from '../../lib/utils';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import tasksFlowImg from '../../assets/images/character_tasks_flow_1797757539581.jpg';

type TaskTab = 'today' | 'upcoming' | 'completed' | 'overdue' | 'all';

const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export function TasksView() {
  const { tasks, createTask, updateTask, deleteTask, reorderTasks, showToast } = useNotebook();
  const [tab, setTab] = useState<TaskTab>('today');
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<PriorityLevel>('medium');
  const [newDue, setNewDue] = useState(todayISO());
  const [newDesc, setNewDesc] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [subtaskInputs, setSubtaskInputs] = useState<Record<string, string>>({});
  const [dragId, setDragId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const today = todayISO();

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const overdue = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < today).length;
    return { total, completed, pending, overdue };
  }, [tasks, today]);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (tab === 'completed') return t.completed;
      if (tab === 'overdue') return !t.completed && Boolean(t.dueDate && t.dueDate < today);
      if (tab === 'today') return !t.completed && (!t.dueDate || t.dueDate === today);
      if (tab === 'upcoming') return !t.completed && Boolean(t.dueDate && t.dueDate > today);
      return true;
    });
  }, [tab, tasks, today]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await createTask({
      title: newTitle.trim(),
      description: newDesc.trim() || undefined,
      priority: newPriority,
      dueDate: newDue || undefined,
      labels: newLabel.trim() ? [newLabel.trim()] : [],
    });
    setNewTitle('');
    setNewDesc('');
    setNewLabel('');
    setShowAddForm(false);
    showToast('Task created');
  };

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const ids = tasks.map((t) => t.id);
    const fromIdx = ids.indexOf(dragId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, dragId);
    reorderTasks(ids);
    setDragId(null);
  };

  const handleAddSubtask = (task: Task) => {
    const val = (subtaskInputs[task.id] || '').trim();
    if (!val) return;
    const next: Subtask[] = [...task.subtasks, { id: safeId('sub'), title: val, completed: false }];
    updateTask(task.id, { subtasks: next });
    setSubtaskInputs((prev) => ({ ...prev, [task.id]: '' }));
  };

  return (
    <div className="space-y-6 nb-animate-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Tasks & Checklists</h1>
          <p className="text-xs opacity-70 mt-1">Drag rows to reorder priorities</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((s) => !s)}
          className="nb-btn-primary min-h-[44px] px-4 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Task</span>
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Tasks', value: stats.total },
          { label: 'Completed', value: stats.completed },
          { label: 'Pending', value: stats.pending },
          { label: 'Overdue', value: stats.overdue },
        ].map((kpi) => (
          <div key={kpi.label} className="nb-surface rounded-2xl p-4">
            <div className="text-xs opacity-70">{kpi.label}</div>
            <div className="font-display font-bold text-2xl font-mono-num mt-1">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Quick Inline Add Form */}
      {showAddForm && (
        <form onSubmit={handleAdd} className="nb-surface rounded-2xl p-5 space-y-3 nb-animate-in">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Task title"
            required
            className="nb-input w-full min-h-[44px] px-3.5 rounded-xl text-sm"
          />
          <textarea
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Description (optional)"
            rows={2}
            className="nb-input w-full p-3.5 rounded-xl text-sm resize-none"
          />
          <div className="grid sm:grid-cols-3 gap-3">
            <select
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value as PriorityLevel)}
              aria-label="Priority"
              className="nb-input min-h-[44px] px-3 rounded-xl text-sm"
            >
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
              <option value="urgent">Urgent priority</option>
            </select>
            <input
              type="date"
              value={newDue}
              onChange={(e) => setNewDue(e.target.value)}
              aria-label="Due date"
              className="nb-input min-h-[44px] px-3 rounded-xl text-sm"
            />
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Label (optional)"
              className="nb-input min-h-[44px] px-3 rounded-xl text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="nb-btn-secondary min-h-[42px] px-4 rounded-xl text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="nb-btn-primary min-h-[42px] px-5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      {/* Segmented Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            ['today', 'Today'],
            ['upcoming', 'Upcoming'],
            ['overdue', 'Overdue'],
            ['completed', 'Completed'],
            ['all', 'All'],
          ] as [TaskTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === key ? 'nb-btn-primary' : 'nb-surface opacity-80 hover:opacity-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Task List */}
      {filtered.length === 0 ? (
        <div className="nb-surface rounded-3xl p-8 md:p-10 text-center space-y-3 flex flex-col items-center">
          <img src={tasksFlowImg} alt="Tasks illustration" className="w-36 h-44 object-contain rounded-2xl nb-float" />
          <p className="font-display text-lg font-semibold">No tasks in {tab}</p>
          <p className="text-sm opacity-75">Add a task or switch sections to review your list.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((task) => {
            const expanded = expandedId === task.id;
            const isOverdue = !task.completed && Boolean(task.dueDate && task.dueDate < today);
            return (
              <div
                key={task.id}
                draggable
                onDragStart={() => setDragId(task.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(task.id)}
                className="nb-surface rounded-2xl p-3.5 md:p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="hidden sm:flex items-center justify-center min-h-[36px] opacity-40 cursor-grab shrink-0"
                    aria-hidden="true"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <button
                    type="button"
                    onClick={() => updateTask(task.id, { completed: !task.completed })}
                    aria-label={task.completed ? 'Mark incomplete' : 'Mark completed'}
                    className={`w-6 h-6 mt-1.5 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      task.completed
                        ? 'bg-[#4CA771] text-[#FFFFFF] border-[#4CA771]'
                        : 'border-[#4CA771]/55'
                    }`}
                  >
                    {task.completed && <Check className="w-4 h-4" strokeWidth={2.5} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : task.id)}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm md:text-base font-medium leading-snug ${
                            task.completed ? 'line-through opacity-55' : ''
                          }`}
                        >
                          {task.title}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs opacity-70 mt-1 font-mono-num">
                        <span className="inline-flex items-center gap-1">
                          <Flag className="w-3 h-3" />
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                        {task.dueDate && (
                          <>
                            <span>·</span>
                            <span>
                              {isOverdue ? 'Overdue · ' : ''}
                              {formatDisplayDate(task.dueDate)}
                            </span>
                          </>
                        )}
                        {task.subtasks.length > 0 && (
                          <>
                            <span>·</span>
                            <span>
                              {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length} subtasks
                            </span>
                          </>
                        )}
                        {task.labels.length > 0 && (
                          <>
                            <span>·</span>
                            <span>{task.labels.map((l) => `#${l}`).join(' ')}</span>
                          </>
                        )}
                      </div>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : task.id)}
                    aria-label="Toggle details"
                    className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(task)}
                    aria-label="Delete task"
                    className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {expanded && (
                  <div className="pt-3 border-t space-y-3 pl-0 sm:pl-9 text-xs">
                    {task.description && <p className="opacity-85 text-sm">{task.description}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={task.priority}
                        onChange={(e) => updateTask(task.id, { priority: e.target.value as PriorityLevel })}
                        aria-label="Change priority"
                        className="nb-input px-2.5 py-1.5 rounded-lg text-xs"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                      <input
                        type="date"
                        value={task.dueDate || ''}
                        onChange={(e) => updateTask(task.id, { dueDate: e.target.value || undefined })}
                        aria-label="Change due date"
                        className="nb-input px-2.5 py-1.5 rounded-lg text-xs"
                      />
                    </div>

                    {/* Subtasks */}
                    <div className="space-y-2">
                      {task.subtasks.map((sub) => (
                        <div key={sub.id} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const next = task.subtasks.map((s) =>
                                s.id === sub.id ? { ...s, completed: !s.completed } : s
                              );
                              updateTask(task.id, { subtasks: next });
                            }}
                            className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer ${
                              sub.completed ? 'bg-[#4CA771] text-[#FFFFFF] border-[#4CA771]' : 'border-[#4CA771]/55'
                            }`}
                          >
                            {sub.completed && <Check className="w-3 h-3" />}
                          </button>
                          <span className={sub.completed ? 'line-through opacity-55 flex-1' : 'flex-1'}>
                            {sub.title}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const next = task.subtasks.filter((s) => s.id !== sub.id);
                              updateTask(task.id, { subtasks: next });
                            }}
                            className="opacity-60 hover:opacity-100 cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={subtaskInputs[task.id] || ''}
                          onChange={(e) =>
                            setSubtaskInputs((prev) => ({ ...prev, [task.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddSubtask(task);
                            }
                          }}
                          placeholder="Add subtask..."
                          className="nb-input flex-1 min-h-[36px] px-3 rounded-lg text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSubtask(task)}
                          className="nb-btn-secondary px-3 min-h-[36px] rounded-lg text-xs font-medium cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete task"
        description={`Remove "${deleteTarget?.title || ''}" permanently?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget) deleteTask(deleteTarget.id);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
