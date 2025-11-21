
import React, { useEffect, useState } from 'react';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { LinkedInCampaign, LinkedInMessage, SequenceStep } from '../types';
import { linkedinService } from '../services/mockDb';
import { useToast } from '../components/ui/Toast';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  UserPlus, Users, MessageSquare, ThumbsUp, ArrowRight, Zap, Plus, 
  ArrowLeft, Play, Pause, MoreHorizontal, Edit2, Trash2, Eye, Clock, CheckCircle, Settings, MousePointer, Send
} from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { Input, Textarea, Select } from '../components/ui/Input';

const CHART_DATA = [
  { name: 'Mon', connections: 12 },
  { name: 'Tue', connections: 19 },
  { name: 'Wed', connections: 15 },
  { name: 'Thu', connections: 28 },
  { name: 'Fri', connections: 34 },
  { name: 'Sat', connections: 22 },
  { name: 'Sun', connections: 10 },
];

export const LinkedInOutreach: React.FC = () => {
  const { addToast } = useToast();
  const [view, setView] = useState<'dashboard' | 'builder'>('dashboard');
  const [campaigns, setCampaigns] = useState<LinkedInCampaign[]>([]);
  const [messages, setMessages] = useState<LinkedInMessage[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<LinkedInCampaign | null>(null);

  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newCampaignName, setNewCampaignName] = useState('');
  
  const [isStepModalOpen, setIsStepModalOpen] = useState(false);
  const [stepData, setStepData] = useState<Partial<SequenceStep>>({ type: 'linkedin_connect' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [camps, msgs] = await Promise.all([
      linkedinService.getAllCampaigns(),
      linkedinService.getMessages()
    ]);
    setCampaigns(camps);
    setMessages(msgs);
  };

  const handleCreateCampaign = async () => {
    if (!newCampaignName) return;
    const newCamp = await linkedinService.addCampaign({
      name: newCampaignName,
      status: 'paused',
      targetAudience: 'General',
      stats: { sent: 0, accepted: 0, replied: 0 },
      steps: [
        { id: 's1', type: 'linkedin_visit', order: 1 },
        { id: 's2', type: 'wait', delayDays: 1, order: 2 },
        { id: 's3', type: 'linkedin_connect', order: 3, content: "Hi {{firstName}}, let's connect!" }
      ]
    });
    setCampaigns([newCamp, ...campaigns]);
    setSelectedCampaign(newCamp);
    setView('builder');
    setIsCreateModalOpen(false);
    setNewCampaignName('');
    addToast('Campaign created successfully', 'success');
  };

  const handleToggleStatus = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = await linkedinService.toggleStatus(id);
    setCampaigns(campaigns.map(c => c.id === id ? updated : c));
    if (selectedCampaign?.id === id) setSelectedCampaign(updated);
    addToast(`Campaign ${updated.status === 'active' ? 'Resumed' : 'Paused'}`, 'info');
  };

  const handleDeleteCampaign = async () => {
    if (!selectedCampaign) return;
    if (confirm("Delete this campaign?")) {
      await linkedinService.delete(selectedCampaign.id);
      setCampaigns(campaigns.filter(c => c.id !== selectedCampaign.id));
      setView('dashboard');
      setSelectedCampaign(null);
      addToast('Campaign deleted', 'info');
    }
  };

  const handleAddStep = async () => {
    if (!selectedCampaign || !stepData.type) return;
    const newStep: SequenceStep = {
      id: `step-${Date.now()}`,
      type: stepData.type as any,
      content: stepData.content,
      delayDays: stepData.delayDays ? parseInt(stepData.delayDays as any) : undefined,
      order: selectedCampaign.steps.length + 1
    };
    const newSteps = [...selectedCampaign.steps, newStep];
    await linkedinService.updateSteps(selectedCampaign.id, newSteps);
    
    const updatedCamp = { ...selectedCampaign, steps: newSteps };
    setCampaigns(campaigns.map(c => c.id === selectedCampaign.id ? updatedCamp : c));
    setSelectedCampaign(updatedCamp);
    setIsStepModalOpen(false);
    addToast('Step added', 'success');
  };

  const handleRemoveStep = async (stepId: string) => {
    if (!selectedCampaign) return;
    const newSteps = selectedCampaign.steps.filter(s => s.id !== stepId);
    await linkedinService.updateSteps(selectedCampaign.id, newSteps);
    const updatedCamp = { ...selectedCampaign, steps: newSteps };
    setCampaigns(campaigns.map(c => c.id === selectedCampaign.id ? updatedCamp : c));
    setSelectedCampaign(updatedCamp);
  };

  // --- Render Helpers ---
  const renderIcon = (type: string) => {
    switch (type) {
      case 'linkedin_connect': return <UserPlus size={18} />;
      case 'linkedin_message': return <MessageSquare size={18} />;
      case 'linkedin_visit': return <Eye size={18} />;
      case 'linkedin_like': return <ThumbsUp size={18} />;
      case 'wait': return <Clock size={18} />;
      default: return <Zap size={18} />;
    }
  };

  const renderStepLabel = (type: string) => {
     switch (type) {
      case 'linkedin_connect': return 'Connect Request';
      case 'linkedin_message': return 'Send Message';
      case 'linkedin_visit': return 'View Profile';
      case 'linkedin_like': return 'Like Post';
      case 'wait': return 'Delay';
      default: return 'Action';
    }
  };

  // --- Views ---

  const renderDashboard = () => (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">LinkedIn Automation</h1>
          <p className="text-gray-400">Manage your network growth and outreach campaigns.</p>
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)} className="flex gap-2">
          <Plus size={16}/> New Campaign
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-[#0077b5]/10 border-[#0077b5]/30">
          <CardBody className="p-4">
            <p className="text-[#0077b5] text-xs uppercase font-bold mb-1">Acceptance Rate</p>
            <h3 className="text-2xl font-bold text-white">42%</h3>
            <p className="text-xs text-gray-400 mt-1">+5% vs last week</p>
          </CardBody>
        </Card>
        <Card className="bg-green-500/10 border-green-500/30">
          <CardBody className="p-4">
            <p className="text-green-500 text-xs uppercase font-bold mb-1">Reply Rate</p>
            <h3 className="text-2xl font-bold text-white">18%</h3>
            <p className="text-xs text-gray-400 mt-1">+2% vs last week</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="p-4">
             <p className="text-gray-400 text-xs uppercase font-bold mb-1">Total Connections</p>
             <h3 className="text-2xl font-bold text-white">1,245</h3>
             <p className="text-xs text-gray-400 mt-1">+14 this week</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="p-4">
             <p className="text-gray-400 text-xs uppercase font-bold mb-1">Active Enrollments</p>
             <h3 className="text-2xl font-bold text-white">342</h3>
             <p className="text-xs text-gray-400 mt-1">Across 3 campaigns</p>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart Section */}
        <div className="lg:col-span-2">
           <Card className="h-full">
             <CardHeader>
               <h3 className="font-bold text-lg">Network Growth</h3>
             </CardHeader>
             <CardBody className="h-[300px]">
               <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={CHART_DATA}>
                    <defs>
                      <linearGradient id="colorConn" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0077b5" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#0077b5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#260e57" vertical={false} />
                    <XAxis dataKey="name" stroke="#6b7280" tick={{fontSize: 12}} />
                    <YAxis stroke="#6b7280" tick={{fontSize: 12}} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e0b4b', borderColor: '#0077b5' }}
                      itemStyle={{ color: '#fff' }}
                    />
                    <Area type="monotone" dataKey="connections" stroke="#0077b5" fillOpacity={1} fill="url(#colorConn)" strokeWidth={2} />
                  </AreaChart>
               </ResponsiveContainer>
             </CardBody>
           </Card>
        </div>

        {/* Inbox Section */}
        <div>
           <Card className="h-full flex flex-col">
             <CardHeader className="flex justify-between items-center">
               <h3 className="font-bold text-lg">Inbox</h3>
               <Button variant="link" size="sm" className="text-xs">Open Messenger</Button>
             </CardHeader>
             <CardBody className="p-0 overflow-y-auto max-h-[300px]">
               {messages.map(msg => (
                 <div key={msg.id} className={`p-3 border-b border-dark-secondary hover:bg-dark-secondary/30 cursor-pointer transition-colors ${msg.unread ? 'bg-dark-surface/50' : ''}`}>
                    <div className="flex gap-3">
                       <div className="relative">
                          <img src={msg.senderAvatar} className="w-9 h-9 rounded-full" alt={msg.senderName} />
                          {msg.unread && <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-primary rounded-full border-2 border-dark"></div>}
                       </div>
                       <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-baseline">
                             <h4 className={`text-sm ${msg.unread ? 'font-bold text-white' : 'text-gray-300'}`}>{msg.senderName}</h4>
                             <span className="text-[10px] text-gray-500">{msg.time}</span>
                          </div>
                          <div className={`text-xs mt-0.5 line-clamp-1 ${msg.unread ? 'text-gray-200 font-medium' : 'text-gray-500'}`}>
                            {msg.isReply ? <span className="text-primary mr-1">↩</span> : null}
                            {msg.content}
                          </div>
                       </div>
                    </div>
                 </div>
               ))}
               <div className="p-2 text-center">
                  <Button variant="outline" size="sm" className="w-full text-xs">View All Messages</Button>
               </div>
             </CardBody>
           </Card>
        </div>
      </div>

      {/* Campaigns Table */}
      <Card>
        <CardHeader>
          <h3 className="font-bold text-lg">Active Campaigns</h3>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
             <thead className="bg-dark-surface text-gray-400 text-xs uppercase font-bold">
                <tr>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Campaign Name</th>
                  <th className="px-6 py-3">Target</th>
                  <th className="px-6 py-3 text-center">Sent</th>
                  <th className="px-6 py-3 text-center">Accepted</th>
                  <th className="px-6 py-3 text-center">Replied</th>
                  <th className="px-6 py-3"></th>
                </tr>
             </thead>
             <tbody className="divide-y divide-dark-secondary">
                {campaigns.map(camp => (
                   <tr 
                     key={camp.id} 
                     className="hover:bg-dark-secondary/30 cursor-pointer group"
                     onClick={() => { setSelectedCampaign(camp); setView('builder'); }}
                   >
                     <td className="px-6 py-4">
                        <button onClick={(e) => handleToggleStatus(e, camp.id)}>
                          {camp.status === 'active' ? (
                            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-500/20 text-green-400 border border-green-500/30 text-xs font-bold w-fit">
                               <Zap size={10} fill="currentColor"/> ACTIVE
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-500/20 text-gray-400 border border-gray-500/30 text-xs font-bold w-fit">
                               <Pause size={10} fill="currentColor"/> PAUSED
                            </span>
                          )}
                        </button>
                     </td>
                     <td className="px-6 py-4 font-medium text-white">{camp.name}</td>
                     <td className="px-6 py-4 text-sm text-gray-400">{camp.targetAudience}</td>
                     <td className="px-6 py-4 text-center text-white font-bold">{camp.stats.sent}</td>
                     <td className="px-6 py-4 text-center text-white font-bold">{camp.stats.accepted}</td>
                     <td className="px-6 py-4 text-center text-white font-bold">{camp.stats.replied}</td>
                     <td className="px-6 py-4 text-right">
                        <ArrowRight size={18} className="text-gray-500 group-hover:text-primary transition-colors" />
                     </td>
                   </tr>
                ))}
             </tbody>
          </table>
        </div>
      </Card>
    </div>
  );

  const renderBuilder = () => {
    if (!selectedCampaign) return null;

    return (
      <div className="h-[calc(100vh-7rem)] flex flex-col animate-in slide-in-from-right-10 duration-300">
        {/* Builder Header */}
        <div className="flex justify-between items-center mb-6 bg-dark-surface/50 p-4 rounded-lg border border-dark-secondary">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => setView('dashboard')}>
              <ArrowLeft size={16} className="mr-2" /> Back
            </Button>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                 {selectedCampaign.name} 
                 <button className="text-gray-500 hover:text-white"><Edit2 size={14}/></button>
              </h2>
              <p className="text-sm text-gray-400">Audience: {selectedCampaign.targetAudience}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
             <div className="flex bg-dark border border-dark-secondary rounded-lg p-1 mr-2">
                <div className="px-3 py-1 text-xs text-gray-400 border-r border-dark-secondary">
                   <span className="block font-bold text-white text-sm">{selectedCampaign.stats.sent}</span> Sent
                </div>
                <div className="px-3 py-1 text-xs text-gray-400 border-r border-dark-secondary">
                   <span className="block font-bold text-green-400 text-sm">{selectedCampaign.stats.accepted}</span> Connected
                </div>
                <div className="px-3 py-1 text-xs text-gray-400">
                   <span className="block font-bold text-blue-400 text-sm">{selectedCampaign.stats.replied}</span> Replied
                </div>
             </div>
             <Button 
               onClick={(e) => handleToggleStatus(e, selectedCampaign.id)}
               className={selectedCampaign.status === 'active' ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-600 hover:bg-gray-700'}
             >
                {selectedCampaign.status === 'active' ? <><Pause size={16} className="mr-2"/> Pause Campaign</> : <><Play size={16} className="mr-2"/> Resume Campaign</>}
             </Button>
             <Button variant="danger" size="sm" onClick={handleDeleteCampaign}>
                <Trash2 size={16}/>
             </Button>
          </div>
        </div>

        {/* Visual Flow Builder */}
        <div className="flex-1 bg-dark-surface/20 border border-dark-secondary rounded-xl relative overflow-hidden flex flex-col">
           <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#4b5563 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
           
           <div className="flex-1 overflow-x-auto overflow-y-hidden flex items-center px-10 custom-scrollbar">
              <div className="flex items-center min-w-max pb-4">
                 {/* Start Node */}
                 <div className="flex flex-col items-center gap-3 shrink-0 relative z-10">
                    <div className="w-14 h-14 rounded-full bg-green-500/20 border-2 border-green-500 flex items-center justify-center text-green-500 shadow-[0_0_15px_rgba(34,197,94,0.3)]">
                       <Zap size={24} fill="currentColor" />
                    </div>
                    <span className="text-xs font-bold bg-dark-surface px-2 py-1 rounded border border-dark-secondary">Start</span>
                 </div>

                 {/* Dynamic Steps */}
                 {selectedCampaign.steps.map((step, idx) => (
                    <React.Fragment key={step.id}>
                       <div className="w-16 h-0.5 bg-gray-600 shrink-0 relative">
                          <div className="absolute -right-1 -top-1 w-2 h-2 bg-gray-600 rounded-full"></div>
                       </div>

                       <div className="flex flex-col items-center gap-3 shrink-0 group relative z-10">
                          <button 
                             onClick={() => handleRemoveStep(step.id)}
                             className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-20 hover:scale-110 shadow-lg"
                          >
                             <Trash2 size={10}/>
                          </button>

                          <div className={`
                             w-52 p-4 rounded-lg border-2 transition-all cursor-pointer relative bg-dark shadow-lg
                             ${step.type === 'wait' ? 'border-orange-500/50 bg-orange-500/5 hover:border-orange-500' : 'border-[#0077b5]/50 bg-[#0077b5]/5 hover:border-[#0077b5]'}
                          `}>
                             <div className="flex items-center gap-3 mb-2">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step.type === 'wait' ? 'bg-orange-500 text-white' : 'bg-[#0077b5] text-white'}`}>
                                   {renderIcon(step.type)}
                                </div>
                                <span className="font-bold text-sm text-white">{renderStepLabel(step.type)}</span>
                             </div>
                             
                             {step.type === 'wait' ? (
                                <div className="text-xs text-gray-300 bg-black/30 p-2 rounded flex items-center gap-2 mt-2">
                                   <Clock size={12}/> Wait for <span className="text-white font-bold">{step.delayDays} days</span>
                                </div>
                             ) : (
                                <div className="text-xs text-gray-300 bg-black/30 p-2 rounded line-clamp-2 h-10 italic mt-2 border border-white/5">
                                   "{step.content || 'No template set...'}"
                                </div>
                             )}
                          </div>
                          <div className="text-[10px] text-gray-500 font-mono bg-dark-surface px-1.5 rounded">Step {idx + 1}</div>
                       </div>
                    </React.Fragment>
                 ))}

                 {/* Add Step Button */}
                 <div className="w-16 h-0.5 bg-gray-600 shrink-0 border-t-2 border-dashed border-gray-600 bg-transparent"></div>
                 <div className="flex flex-col items-center gap-2">
                    <button 
                      onClick={() => setIsStepModalOpen(true)}
                      className="w-12 h-12 rounded-full border-2 border-dashed border-gray-500 flex items-center justify-center text-gray-500 hover:text-primary hover:border-primary hover:bg-primary/10 transition-all shrink-0"
                    >
                        <Plus size={24} />
                    </button>
                    <span className="text-[10px] text-gray-500">Add Action</span>
                 </div>

              </div>
           </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {view === 'dashboard' ? renderDashboard() : renderBuilder()}

      {/* Create Campaign Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create LinkedIn Campaign"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateCampaign}>Create & Build</Button>
          </>
        }
      >
         <Input 
           label="Campaign Name"
           placeholder="e.g. Q3 Hiring Manager Outreach"
           value={newCampaignName}
           onChange={(e) => setNewCampaignName(e.target.value)}
           autoFocus
         />
      </Modal>

      {/* Add Step Modal */}
      <Modal
        isOpen={isStepModalOpen}
        onClose={() => setIsStepModalOpen(false)}
        title="Add Sequence Step"
        footer={
          <>
             <Button variant="outline" onClick={() => setIsStepModalOpen(false)}>Cancel</Button>
             <Button onClick={handleAddStep}>Add Step</Button>
          </>
        }
      >
         <Select 
            label="Action Type"
            value={stepData.type}
            onChange={(e) => setStepData({...stepData, type: e.target.value as any})}
         >
            <option value="linkedin_connect">Send Connection Request</option>
            <option value="linkedin_message">Send Message</option>
            <option value="linkedin_visit">View Profile</option>
            <option value="linkedin_like">Like Recent Post</option>
            <option value="wait">Wait / Delay</option>
         </Select>

         {stepData.type === 'wait' ? (
            <Input 
               label="Delay (Days)"
               type="number"
               value={stepData.delayDays || ''}
               onChange={(e) => setStepData({...stepData, delayDays: e.target.value as any})}
            />
         ) : (stepData.type === 'linkedin_connect' || stepData.type === 'linkedin_message') && (
            <Textarea 
               label="Message Template"
               placeholder="Hi {{firstName}}, ..."
               value={stepData.content || ''}
               onChange={(e) => setStepData({...stepData, content: e.target.value})}
            />
         )}
      </Modal>
    </>
  );
};