
import React, { useState, useRef, useEffect } from 'react';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useNavigate } from 'react-router-dom';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  Cell
} from 'recharts';
import { 
  Mail, Users, MousePointer, CheckCircle, Search, Filter, Clock, 
  ChevronDown, X, Check, Target, DollarSign, CheckSquare, Square, 
  Phone, Plus, Trash2, Calendar, Circle, CheckCircle2, 
  Linkedin, Briefcase, ArrowUpRight, ArrowDownRight, Zap, Send
} from 'lucide-react';
import { useToast } from '../components/ui/Toast';
import { leadService, dealService, sequenceService, taskService } from '../services/mockDb';
import { Task, Deal } from '../types';

// --- Mock Data Generators ---
const generateActivityData = () => [
  { name: 'Mon', sent: 45, engaged: 24 },
  { name: 'Tue', sent: 52, engaged: 35 },
  { name: 'Wed', sent: 38, engaged: 42 },
  { name: 'Thu', sent: 65, engaged: 48 },
  { name: 'Fri', sent: 48, engaged: 38 },
  { name: 'Sat', sent: 15, engaged: 8 },
  { name: 'Sun', sent: 10, engaged: 5 },
];

const now = new Date();
const getRelativeDate = (minutesAgo: number) => new Date(now.getTime() - minutesAgo * 60000);

const MOCK_ACTIVITIES = [
  { id: 1, type: 'email_opened', user: 'John Doe', description: 'opened "Q3 Proposal"', time: '2 min ago', timestamp: getRelativeDate(2), icon: Mail, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  { id: 2, type: 'new_lead', user: 'Sarah Smith', description: 'added from LinkedIn', time: '15 min ago', timestamp: getRelativeDate(15), icon: Users, color: 'text-green-400', bg: 'bg-green-500/20' },
  { id: 3, type: 'deal_stage', user: 'TechFlow', description: 'moved to In Progress', time: '1 hr ago', timestamp: getRelativeDate(60), icon: Briefcase, color: 'text-orange-400', bg: 'bg-orange-500/20' },
  { id: 4, type: 'reply', user: 'Emily Chen', description: 'replied to "Follow up"', time: '2 hrs ago', timestamp: getRelativeDate(120), icon: CheckCircle, color: 'text-purple-400', bg: 'bg-purple-500/20' },
  { id: 5, type: 'meeting', user: 'Mike Brown', description: 'scheduled a demo', time: '3 hrs ago', timestamp: getRelativeDate(180), icon: Calendar, color: 'text-pink-400', bg: 'bg-pink-500/20' },
];

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  
  // State
  const [dateRange, setDateRange] = useState('This Week');
  const [stats, setStats] = useState({
    totalLeads: 0,
    pipelineValue: 0,
    activeDeals: 0,
    emailsSent: 0,
    meetingsBooked: 8 // Mock
  });
  const [chartData] = useState(generateActivityData());
  const [topDeals, setTopDeals] = useState<Deal[]>([]);
  
  // Task State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskTab, setTaskTab] = useState<'active' | 'completed' | 'all'>('active');
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'high' | 'medium' | 'low'>('medium');

  useEffect(() => {
    const fetchData = async () => {
      const [leads, deals, sequences, tasksData] = await Promise.all([
        leadService.getAll(),
        dealService.getAll(),
        sequenceService.getAll(),
        taskService.getAll()
      ]);

      const totalLeads = leads.length;
      const pipelineValue = deals.reduce((sum, deal) => sum + deal.value, 0);
      const activeDeals = deals.filter(d => d.stage !== 'closed').length;
      const emailsSent = sequences.reduce((sum, seq) => sum + seq.stats.sent, 0);

      setStats({
        totalLeads,
        pipelineValue,
        activeDeals,
        emailsSent,
        meetingsBooked: 8
      });

      // Top Deals (High Value, Open)
      const openDeals = deals
        .filter(d => d.stage !== 'closed')
        .sort((a, b) => b.value - a.value)
        .slice(0, 4);
      setTopDeals(openDeals);

      // Tasks
      setTasks(tasksData.sort((a, b) => {
        if (a.completed === b.completed) {
             const pMap = { high: 3, medium: 2, low: 1 };
             return pMap[b.priority] - pMap[a.priority];
        }
        return a.completed ? 1 : -1;
      }));
    };
    fetchData();
  }, []);

  // --- Task Handlers ---
  const handleToggleTask = async (id: string) => {
    await taskService.toggleComplete(id);
    setTasks(prev => {
      const updated = prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
      return updated.sort((a, b) => {
        if (a.completed === b.completed) {
             const pMap = { high: 3, medium: 2, low: 1 };
             return pMap[b.priority] - pMap[a.priority];
        }
        return a.completed ? 1 : -1;
      });
    });
    addToast('Task updated', 'success');
  };

  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) return;
    const newTask = await taskService.add({
      title: newTaskTitle,
      dueDate: 'Today',
      priority: newTaskPriority,
      completed: false,
      type: 'todo'
    });
    setTasks(prev => [newTask, ...prev]);
    setNewTaskTitle('');
    setIsAddingTask(false);
    addToast('Task added', 'success');
  };

  const handleDeleteTask = async (id: string) => {
    await taskService.delete(id);
    setTasks(prev => prev.filter(t => t.id !== id));
    addToast('Task removed', 'info');
  };

  const visibleTasks = tasks.filter(t => {
    if (taskTab === 'active') return !t.completed;
    if (taskTab === 'completed') return t.completed;
    return true;
  });

  // --- Helper Components ---
  const renderTrend = (positive: boolean, value: string) => (
    <div className={`flex items-center text-xs font-medium ${positive ? 'text-green-400' : 'text-red-400'}`}>
      {positive ? <ArrowUpRight size={12} className="mr-1"/> : <ArrowDownRight size={12} className="mr-1"/>}
      {value}
    </div>
  );

  const renderPriorityBadge = (priority: string) => {
    const colors = {
      high: 'bg-red-500/20 text-red-400 border-red-500/30',
      medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      low: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    };
    return (
      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase border ${colors[priority as keyof typeof colors]}`}>
        {priority}
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Good Morning, Jane <span className="inline-block animate-pulse">👋</span>
          </h1>
          <p className="text-gray-400 mt-1">Here's your daily briefing for <span className="text-primary font-semibold">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
           <div className="relative">
             <select 
               value={dateRange}
               onChange={(e) => setDateRange(e.target.value)}
               className="appearance-none bg-dark-surface border border-dark-secondary text-white text-sm rounded-lg pl-4 pr-10 py-2 focus:outline-none focus:border-primary cursor-pointer hover:bg-dark-secondary/50 transition-colors"
             >
               <option>Today</option>
               <option>This Week</option>
               <option>This Month</option>
               <option>Last Quarter</option>
             </select>
             <ChevronDown size={14} className="absolute right-3 top-3 text-gray-400 pointer-events-none" />
           </div>
           
           <div className="h-8 w-px bg-dark-secondary hidden md:block mx-1"></div>

           <Button size="sm" className="gap-2" onClick={() => navigate('/prospects')} variant="secondary">
             <Users size={16} /> Add Lead
           </Button>
           <Button size="sm" className="gap-2" onClick={() => navigate('/deals')} variant="secondary">
             <DollarSign size={16} /> Add Deal
           </Button>
           <Button size="sm" className="gap-2 bg-primary hover:bg-primary-hover" onClick={() => navigate('/email')}>
             <Send size={16} /> Compose
           </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Pipeline Value', value: `$${stats.pipelineValue.toLocaleString()}`, trend: '+12% vs last week', positive: true, icon: Briefcase, color: 'from-blue-600 to-blue-400' },
          { label: 'Active Deals', value: stats.activeDeals, trend: '-2% vs last week', positive: false, icon: Zap, color: 'from-orange-500 to-yellow-500' },
          { label: 'Emails Sent', value: stats.emailsSent, trend: '+18% vs last week', positive: true, icon: Mail, color: 'from-purple-600 to-pink-500' },
          { label: 'Meetings Booked', value: stats.meetingsBooked, trend: '+4 this week', positive: true, icon: Calendar, color: 'from-green-500 to-emerald-400' },
        ].map((stat, idx) => (
          <div key={idx} className="group relative p-[1px] rounded-2xl bg-gradient-to-br from-white/10 to-white/0 overflow-hidden">
             <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
             <div className="relative h-full bg-dark-surface/90 backdrop-blur-xl rounded-2xl p-6 border border-white/5">
                <div className="flex justify-between items-start mb-4">
                   <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color} shadow-lg shadow-${stat.color.split('-')[1]}-500/20`}>
                      <stat.icon size={20} className="text-white" />
                   </div>
                   {renderTrend(stat.positive, stat.trend)}
                </div>
                <div>
                   <h3 className="text-3xl font-bold text-white tracking-tight">{stat.value}</h3>
                   <p className="text-sm text-gray-400 font-medium mt-1">{stat.label}</p>
                </div>
             </div>
          </div>
        ))}
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         
         {/* Left Column (Charts & Deals) */}
         <div className="lg:col-span-2 space-y-8">
            
            {/* Charts Row */}
            <Card className="overflow-hidden border-dark-secondary/50">
               <CardHeader className="flex flex-row justify-between items-center bg-dark-surface/30 border-b border-white/5">
                  <div className="flex items-center gap-2">
                     <div className="p-1.5 bg-primary/10 rounded-md"><Users size={16} className="text-primary"/></div>
                     <h3 className="font-bold text-white">Outreach Performance</h3>
                  </div>
                  <div className="flex gap-2">
                     <div className="flex items-center gap-1.5 text-xs">
                        <span className="w-2 h-2 rounded-full bg-primary"></span> Sent
                     </div>
                     <div className="flex items-center gap-1.5 text-xs">
                        <span className="w-2 h-2 rounded-full bg-emerald-400"></span> Engaged
                     </div>
                  </div>
               </CardHeader>
               <CardBody className="h-[320px] bg-gradient-to-b from-dark-surface/50 to-transparent">
                  <ResponsiveContainer width="100%" height="100%">
                     <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                           <linearGradient id="colorSent" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#8c52ff" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#8c52ff" stopOpacity={0}/>
                           </linearGradient>
                           <linearGradient id="colorEngaged" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#34d399" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#34d399" stopOpacity={0}/>
                           </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#260e57" vertical={false} />
                        <XAxis dataKey="name" stroke="#6b7280" tick={{fontSize: 12}} axisLine={false} tickLine={false} dy={10} />
                        <YAxis stroke="#6b7280" tick={{fontSize: 12}} axisLine={false} tickLine={false} />
                        <Tooltip 
                           contentStyle={{ backgroundColor: '#110230', borderColor: '#260e57', borderRadius: '8px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)' }}
                           itemStyle={{ color: '#fff', fontSize: '12px' }}
                           cursor={{ stroke: '#ffffff10', strokeWidth: 1 }}
                        />
                        <Area type="monotone" dataKey="sent" stroke="#8c52ff" strokeWidth={3} fillOpacity={1} fill="url(#colorSent)" />
                        <Area type="monotone" dataKey="engaged" stroke="#34d399" strokeWidth={3} fillOpacity={1} fill="url(#colorEngaged)" />
                     </AreaChart>
                  </ResponsiveContainer>
               </CardBody>
            </Card>

            {/* Deals Watchlist */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               {/* Top Deals */}
               <Card className="border-dark-secondary/50 h-full">
                  <CardHeader className="flex justify-between items-center bg-dark-surface/30 border-b border-white/5">
                     <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-orange-500/10 rounded-md"><DollarSign size={16} className="text-orange-500"/></div>
                        <h3 className="font-bold text-white">Deals Watchlist</h3>
                     </div>
                     <Button variant="link" size="sm" className="text-xs h-auto p-0 text-gray-400 hover:text-white" onClick={() => navigate('/deals')}>View Pipeline</Button>
                  </CardHeader>
                  <div className="divide-y divide-white/5">
                     {topDeals.length > 0 ? (
                        topDeals.map(deal => (
                           <div key={deal.id} className="p-4 hover:bg-dark-surface/50 transition-colors cursor-pointer" onClick={() => navigate('/deals')}>
                              <div className="flex justify-between items-center mb-1">
                                 <span className="font-bold text-white text-sm">{deal.title}</span>
                                 <span className="text-xs font-mono font-bold text-green-400 bg-green-500/10 px-1.5 py-0.5 rounded border border-green-500/20">
                                    ${deal.value.toLocaleString()}
                                 </span>
                              </div>
                              <div className="flex justify-between items-center text-xs text-gray-400">
                                 <span className="flex items-center gap-1"><Briefcase size={10}/> {deal.leadName}</span>
                                 <span className={`uppercase font-semibold ${
                                    deal.stage === 'in-progress' ? 'text-yellow-500' : 'text-blue-500'
                                 }`}>{deal.stage.replace('-', ' ')}</span>
                              </div>
                           </div>
                        ))
                     ) : (
                        <div className="p-8 text-center text-gray-500">No active deals found.</div>
                     )}
                  </div>
               </Card>

               {/* Monthly Goals - Redesigned */}
               <Card className="border-dark-secondary/50 h-full">
                  <CardHeader className="flex justify-between items-center bg-dark-surface/30 border-b border-white/5">
                     <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-green-500/10 rounded-md"><Target size={16} className="text-green-500"/></div>
                        <h3 className="font-bold text-white">Monthly Goals</h3>
                     </div>
                     <span className="text-xs text-gray-500">March</span>
                  </CardHeader>
                  <CardBody className="space-y-6">
                     {[
                        { label: 'Revenue', current: 32500, target: 50000, color: 'bg-green-500' },
                        { label: 'Meetings', current: 8, target: 20, color: 'bg-blue-500' },
                        { label: 'New Deals', current: 22, target: 25, color: 'bg-purple-500' },
                     ].map((goal, i) => {
                        const percent = Math.min(100, Math.round((goal.current / goal.target) * 100));
                        return (
                           <div key={i}>
                              <div className="flex justify-between text-sm mb-2">
                                 <span className="text-gray-300">{goal.label}</span>
                                 <span className="font-bold text-white">{percent}%</span>
                              </div>
                              <div className="h-2.5 bg-dark-secondary rounded-full overflow-hidden shadow-inner">
                                 <div 
                                    className={`h-full rounded-full ${goal.color} shadow-lg shadow-${goal.color.replace('bg-', '')}/50 transition-all duration-1000 ease-out`} 
                                    style={{ width: `${percent}%` }}
                                 ></div>
                              </div>
                              <p className="text-xs text-gray-500 mt-1 text-right">
                                 {goal.current.toLocaleString()} / {goal.target.toLocaleString()}
                              </p>
                           </div>
                        );
                     })}
                  </CardBody>
               </Card>
            </div>
         </div>

         {/* Right Column (Tasks & Feed) */}
         <div className="space-y-8">
            
            {/* Tasks Widget */}
            <Card className="flex flex-col max-h-[500px] border-dark-secondary/50">
               <div className="p-4 border-b border-white/5 bg-dark-surface/30 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                     <div className="p-1.5 bg-purple-500/10 rounded-md"><CheckSquare size={16} className="text-purple-500"/></div>
                     <h3 className="font-bold text-white">Tasks</h3>
                  </div>
                  {!isAddingTask && <button onClick={() => setIsAddingTask(true)} className="text-gray-400 hover:text-white p-1 rounded hover:bg-white/5"><Plus size={16}/></button>}
               </div>

               {/* Task Tabs */}
               <div className="flex border-b border-white/5">
                  {(['active', 'completed', 'all'] as const).map(tab => (
                     <button
                        key={tab}
                        onClick={() => setTaskTab(tab)}
                        className={`flex-1 py-2 text-xs font-medium capitalize transition-colors ${
                           taskTab === tab ? 'text-primary border-b-2 border-primary bg-primary/5' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                        }`}
                     >
                        {tab}
                     </button>
                  ))}
               </div>

               <div className="flex-1 overflow-y-auto custom-scrollbar p-0">
                  {isAddingTask && (
                     <div className="p-3 bg-dark-surface/50 border-b border-white/5 animate-in fade-in slide-in-from-top-2">
                        <input 
                           autoFocus
                           className="w-full bg-dark border border-dark-secondary rounded px-2 py-1.5 text-sm text-white mb-2 focus:border-primary focus:outline-none"
                           placeholder="Task description..."
                           value={newTaskTitle}
                           onChange={e => setNewTaskTitle(e.target.value)}
                           onKeyDown={e => e.key === 'Enter' && handleAddTask()}
                        />
                        <div className="flex justify-between items-center">
                           <div className="flex gap-1">
                              {(['high', 'medium', 'low'] as const).map(p => (
                                 <button 
                                    key={p} 
                                    onClick={() => setNewTaskPriority(p)}
                                    className={`w-4 h-4 rounded-full border ${newTaskPriority === p ? (p==='high'?'bg-red-500 border-red-500':p==='medium'?'bg-yellow-500 border-yellow-500':'bg-blue-500 border-blue-500') : 'border-gray-600 bg-transparent'}`}
                                    title={p}
                                 />
                              ))}
                           </div>
                           <div className="flex gap-2">
                              <Button size="sm" variant="outline" className="h-6 px-2 text-xs" onClick={() => setIsAddingTask(false)}>Cancel</Button>
                              <Button size="sm" className="h-6 px-2 text-xs" onClick={handleAddTask}>Add</Button>
                           </div>
                        </div>
                     </div>
                  )}

                  {visibleTasks.length > 0 ? (
                     visibleTasks.map(task => (
                        <div key={task.id} className="group flex gap-3 p-3 hover:bg-dark-surface/30 transition-colors border-b border-white/5 last:border-0">
                           <button onClick={() => handleToggleTask(task.id)} className="mt-0.5 shrink-0 text-gray-500 hover:text-primary transition-colors">
                              {task.completed ? <CheckCircle2 size={16} className="text-green-400"/> : <Circle size={16}/>}
                           </button>
                           <div className="flex-1 min-w-0">
                              <p className={`text-sm ${task.completed ? 'text-gray-500 line-through' : 'text-gray-200'}`}>{task.title}</p>
                              <div className="flex items-center gap-2 mt-1">
                                 {renderPriorityBadge(task.priority)}
                                 <span className="text-[10px] text-gray-500">{task.dueDate}</span>
                              </div>
                           </div>
                           <button onClick={() => handleDeleteTask(task.id)} className="self-start opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition-opacity">
                              <Trash2 size={14}/>
                           </button>
                        </div>
                     ))
                  ) : (
                     <div className="p-8 text-center text-gray-500 text-sm">No tasks found.</div>
                  )}
               </div>
            </Card>

            {/* Activity Feed */}
            <Card className="border-dark-secondary/50 h-[400px] flex flex-col">
               <CardHeader className="flex justify-between items-center bg-dark-surface/30 border-b border-white/5">
                   <div className="flex items-center gap-2">
                     <div className="p-1.5 bg-blue-500/10 rounded-md"><Clock size={16} className="text-blue-500"/></div>
                     <h3 className="font-bold text-white">Recent Activity</h3>
                  </div>
               </CardHeader>
               <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
                  <div className="space-y-6 relative before:absolute before:left-3.5 before:top-2 before:bottom-4 before:w-px before:bg-dark-secondary">
                     {MOCK_ACTIVITIES.map(activity => (
                        <div key={activity.id} className="relative pl-10">
                           <div className={`absolute left-0 top-0 w-7 h-7 rounded-full ${activity.bg} border border-dark flex items-center justify-center z-10`}>
                              <activity.icon size={12} className={activity.color} />
                           </div>
                           <div>
                              <p className="text-sm text-gray-200">
                                 <span className="font-bold hover:text-primary cursor-pointer transition-colors">{activity.user}</span> {activity.description}
                              </p>
                              <span className="text-xs text-gray-500 mt-0.5 block">{activity.time}</span>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
               <div className="p-3 border-t border-white/5 text-center">
                  <Button variant="link" size="sm" className="text-xs h-auto p-0 text-gray-400 hover:text-white">View All History</Button>
               </div>
            </Card>

         </div>
      </div>
    </div>
  );
};
