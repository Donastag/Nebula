import React, { useState, useEffect } from 'react';
import { GlassCard } from './ui/GlassCard';
import { NeonButton } from './ui/NeonButton';
import { MOCK_TEMPLATES } from '../constants';
import { generateEmailTemplate, generateEmailImage } from '../services/geminiService';
import { Search, Plus, Edit, Trash2, Sparkles, Image as ImageIcon, Eye, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { EmailTemplate } from '../types';
import { supabase } from '../services/supabase';

const Templates: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [templates, setTemplates] = useState<EmailTemplate[]>(MOCK_TEMPLATES);
  const [isLoading, setIsLoading] = useState(false);
  const [isUsingSupabase, setIsUsingSupabase] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [newTemplate, setNewTemplate] = useState({
    name: '',
    subject: '',
    body: '',
    backgroundImage: null as File | null,
    backgroundImageUrl: ''
  });

  useEffect(() => {
    const fetchTemplates = async () => {
      if (!supabase) return;

      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('email_templates')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw error;

        if (data) {
          const mappedData: EmailTemplate[] = data.map(item => ({
            id: item.id,
            name: item.name,
            subject: item.subject,
            body: item.body_html,
            previewImage: item.background_url,
            tags: []
          }));
          setTemplates(mappedData);
          setIsUsingSupabase(true);
        }
      } catch (error) {
        console.error('Error fetching templates from Supabase:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTemplates();
  }, []);

  const filteredTemplates = templates.filter(t => 
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleAIGeneration = async () => {
    if (!aiPrompt.trim()) return;

    setAiLoading(true);
    try {
      const [emailContent, previewImage] = await Promise.all([
        generateEmailTemplate(aiPrompt),
        generateEmailImage('professional corporate email header')
      ]);

      const newTemplate: EmailTemplate = {
        id: Date.now().toString(),
        name: `AI Generated - ${new Date().toLocaleDateString()}`,
        subject: emailContent.subject,
        body: emailContent.body,
        previewImage: previewImage || undefined,
        tags: ['AI Generated', 'Automation']
      };

      setTemplates(prev => [newTemplate, ...prev]);
      setShowAIModal(false);
      setAiPrompt('');
    } catch (error) {
      console.error('AI generation failed:', error);
    } finally {
      setAiLoading(false);
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;

    if (supabase && isUsingSupabase) {
      try {
        const { error } = await supabase
          .from('email_templates')
          .delete()
          .eq('id', templateId);

        if (error) throw error;
        setTemplates(prev => prev.filter(t => t.id !== templateId));
      } catch (error) {
        console.error('Error deleting template:', error);
      }
    } else {
      // Remove from local state for mock data
      setTemplates(prev => prev.filter(t => t.id !== templateId));
    }
  };

  const handleSaveTemplate = async (template: EmailTemplate) => {
    if (supabase && isUsingSupabase) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('User not authenticated');

        const dataToUpsert = {
          id: template.id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/) ? template.id : undefined,
          user_id: user.id,
          name: template.name,
          subject: template.subject,
          body_html: template.body,
          background_url: template.previewImage,
          is_default: false
        };
        const { error } = await supabase
          .from('email_templates')
          .upsert(dataToUpsert, { onConflict: 'id' });

        if (error) throw error;
      } catch (error) {
        console.error('Error saving template:', error);
      }
    }
    // For mock data, it's already in state
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setNewTemplate(prev => ({ ...prev, backgroundImage: file }));
      
      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        setNewTemplate(prev => ({ 
          ...prev, 
          backgroundImageUrl: e.target?.result as string 
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateTemplate = async () => {
    if (!newTemplate.name.trim() || !newTemplate.subject.trim() || !newTemplate.body.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    const template: EmailTemplate = {
      id: Date.now().toString(),
      name: newTemplate.name,
      subject: newTemplate.subject,
      body: newTemplate.body,
      previewImage: newTemplate.backgroundImageUrl || undefined,
      tags: ['Custom', 'Manual']
    };

    // Add to local state
    setTemplates(prev => [template, ...prev]);

    // Save to Supabase if connected
    if (supabase && isUsingSupabase) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('User not authenticated');

        const dataToInsert = {
          user_id: user.id,
          name: template.name,
          subject: template.subject,
          body_html: template.body,
          background_url: template.previewImage,
          is_default: false
        };

        const { error } = await supabase
          .from('email_templates')
          .insert(dataToInsert);

        if (error) throw error;
      } catch (error) {
        console.error('Error saving template:', error);
      }
    }

    // Reset form and close modal
    setNewTemplate({
      name: '',
      subject: '',
      body: '',
      backgroundImage: null,
      backgroundImageUrl: ''
    });
    setShowCreateModal(false);
  };

  const handleEditTemplate = (template: EmailTemplate) => {
    setEditingTemplate(template);
    setNewTemplate({
      name: template.name,
      subject: template.subject,
      body: template.body,
      backgroundImage: null,
      backgroundImageUrl: template.previewImage || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateTemplate = async () => {
    if (!editingTemplate || !newTemplate.name.trim() || !newTemplate.subject.trim() || !newTemplate.body.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    const updatedTemplate: EmailTemplate = {
      ...editingTemplate,
      name: newTemplate.name,
      subject: newTemplate.subject,
      body: newTemplate.body,
      previewImage: newTemplate.backgroundImageUrl || editingTemplate.previewImage
    };

    // Update local state
    setTemplates(prev => prev.map(t => t.id === editingTemplate.id ? updatedTemplate : t));

    // Update in Supabase if connected
    if (supabase && isUsingSupabase) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('User not authenticated');

        const dataToUpdate = {
          name: updatedTemplate.name,
          subject: updatedTemplate.subject,
          body_html: updatedTemplate.body,
          background_url: updatedTemplate.previewImage
        };

        const { error } = await supabase
          .from('email_templates')
          .update(dataToUpdate)
          .eq('id', editingTemplate.id);

        if (error) throw error;
      } catch (error) {
        console.error('Error updating template:', error);
      }
    }

    // Reset form and close modal
    setNewTemplate({
      name: '',
      subject: '',
      body: '',
      backgroundImage: null,
      backgroundImageUrl: ''
    });
    setEditingTemplate(null);
    setShowEditModal(false);
  };

  const resetEditForm = () => {
    setNewTemplate({
      name: '',
      subject: '',
      body: '',
      backgroundImage: null,
      backgroundImageUrl: ''
    });
    setEditingTemplate(null);
    setShowEditModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-white">Template Library</h2>
          <p className="text-gray-400 font-tech">AI-powered email templates for automation.</p>
        </div>
        
        <div className="flex gap-3">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search templates..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-royal-900/50 backdrop-blur-md border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-neon-purple focus:shadow-[0_0_15px_rgba(157,0,255,0.2)] transition-all"
            />
          </div>
          <NeonButton 
            variant="primary" 
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setShowCreateModal(true)}
          >
            Create Template
          </NeonButton>
          <NeonButton 
            variant="secondary" 
            icon={<Sparkles className="w-4 h-4" />}
            onClick={() => setShowAIModal(true)}
          >
            AI Generate
          </NeonButton>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="animate-spin h-8 w-8 border-2 border-neon-purple border-t-transparent rounded-full" />
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredTemplates.map((template) => (
              <GlassCard key={template.id} hoverEffect className="p-4 group">
                {/* Email Preview Mock */}
                <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200 mb-4">
                  {/* Email Header */}
                  <div className="bg-gray-50 px-3 py-2 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-neon-purple rounded-full flex items-center justify-center text-white text-xs font-bold">
                          N
                        </div>
                        <span className="text-xs font-medium text-gray-700">NebulaMail</span>
                      </div>
                      <span className="text-xs text-gray-500">
                        {new Date().toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  
                  {/* Email Content Preview */}
                  <div 
                    className="relative p-3 min-h-[120px]"
                    style={{
                      backgroundImage: template.previewImage ? `url(${template.previewImage})` : undefined,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      backgroundColor: '#f9fafb'
                    }}
                  >
                    {/* Translucent overlay */}
                    {template.previewImage && (
                      <div className="absolute inset-0 bg-black/30" />
                    )}
                    
                    <div className="relative z-10">
                      <div className="bg-white/90 backdrop-blur-sm rounded border border-white/50 p-2 text-xs">
                        <p className="font-semibold text-gray-800 mb-1 truncate">
                          {template.subject || 'Email Subject'}
                        </p>
                        <p className="text-gray-600 line-clamp-3">
                          {template.body.substring(0, 100) + (template.body.length > 100 ? '...' : '')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-bold text-white truncate">{template.name}</h3>
                    <p className="text-sm text-gray-400 truncate">{template.subject}</p>
                  </div>
                  <div className="flex gap-1 ml-2">
                    <button 
                      onClick={() => {
                        setSelectedTemplate(template);
                        setShowPreview(true);
                      }}
                      className="p-2 text-gray-400 hover:text-neon-blue transition-colors"
                      title="Preview Email"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleEditTemplate(template)}
                      className="p-2 text-gray-400 hover:text-neon-purple transition-colors" 
                      title="Edit Template"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDeleteTemplate(template.id)}
                      className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                      title="Delete Template"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {template.tags.map((tag, index) => (
                    <span 
                      key={index}
                      className="px-2 py-1 bg-neon-purple/20 text-neon-purple text-xs rounded-full border border-neon-purple/30"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <NeonButton 
                  variant="secondary" 
                  className="w-full"
                  onClick={() => handleSaveTemplate(template)}
                >
                  Save Template
                </NeonButton>
              </GlassCard>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
      
      {!isUsingSupabase && !isLoading && (
        <div className="mt-8 p-4 bg-royal-800/30 rounded-xl border border-white/5 text-center text-gray-400 text-sm">
          Showing demo templates. Connect to Supabase to save and manage your templates.
        </div>
      )}

      {/* AI Generation Modal */}
      <AnimatePresence>
        {showAIModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={() => setShowAIModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-royal-900 border border-white/10 rounded-2xl p-8 max-w-2xl w-full mx-4"
            >
              <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-neon-purple" />
                AI Template Generator
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Describe your template requirements</label>
                  <textarea
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="e.g., Create a professional welcome email for new employees with company values and next steps..."
                    className="w-full h-32 bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-neon-purple focus:outline-none transition-colors resize-none"
                  />
                </div>
                
                <div className="flex gap-3 justify-end">
                  <NeonButton 
                    variant="secondary" 
                    onClick={() => setShowAIModal(false)}
                  >
                    Cancel
                  </NeonButton>
                  <NeonButton 
                    variant="primary" 
                    onClick={handleAIGeneration}
                    loading={aiLoading}
                    icon={!aiLoading ? <Sparkles className="w-4 h-4" /> : undefined}
                  >
                    Generate Template
                  </NeonButton>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Template Modal */}
      <AnimatePresence>
        {showEditModal && editingTemplate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={resetEditForm}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-royal-900 border border-white/10 rounded-2xl p-8 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Edit className="w-6 h-6 text-neon-purple" />
                  Edit Template
                </h3>
                <button 
                  onClick={resetEditForm}
                  className="text-gray-400 hover:text-white transition-colors text-xl"
                >
                  ✕
                </button>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Form Section */}
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Template Name *</label>
                    <input
                      type="text"
                      value={newTemplate.name}
                      onChange={(e) => setNewTemplate(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Welcome Email Template"
                      className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-neon-blue focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Subject *</label>
                    <input
                      type="text"
                      value={newTemplate.subject}
                      onChange={(e) => setNewTemplate(prev => ({ ...prev, subject: e.target.value }))}
                      placeholder="Welcome to the team, {{name}}!"
                      className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-neon-blue focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Email Body *</label>
                    <textarea
                      value={newTemplate.body}
                      onChange={(e) => setNewTemplate(prev => ({ ...prev, body: e.target.value }))}
                      placeholder="Dear {{name}},&#10;&#10;Welcome to our team! We're excited to have you join us..."
                      rows={8}
                      className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-neon-blue focus:outline-none transition-colors resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Background Image</label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                        id="background-upload-edit"
                      />
                      <label
                        htmlFor="background-upload-edit"
                        className="flex items-center justify-center w-full h-32 border-2 border-dashed border-white/20 rounded-lg cursor-pointer hover:border-neon-blue transition-colors group"
                      >
                        {newTemplate.backgroundImageUrl ? (
                          <img 
                            src={newTemplate.backgroundImageUrl} 
                            alt="Background preview"
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <div className="text-center">
                            <ImageIcon className="w-8 h-8 text-gray-400 mx-auto mb-2 group-hover:text-neon-blue transition-colors" />
                            <p className="text-gray-400 text-sm group-hover:text-neon-blue transition-colors">
                              Click to change background image
                            </p>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <NeonButton 
                      variant="secondary" 
                      onClick={resetEditForm}
                      className="flex-1"
                    >
                      Cancel
                    </NeonButton>
                    <NeonButton 
                      variant="primary" 
                      onClick={handleUpdateTemplate}
                      icon={<Edit className="w-4 h-4" />}
                      className="flex-1"
                    >
                      Update Template
                    </NeonButton>
                  </div>
                </div>

                {/* Preview Section */}
                <div className="space-y-4">
                  <h4 className="text-lg font-bold text-white">Live Preview</h4>
                  
                  <div className="bg-white rounded-lg shadow-2xl overflow-hidden border border-gray-200">
                    {/* Email Header */}
                    <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-neon-purple rounded-full flex items-center justify-center text-white text-sm font-bold">
                            N
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900">NebulaMail</p>
                            <p className="text-xs text-gray-500">noreply@nebula-mail.io</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-500">{new Date().toLocaleDateString()}</p>
                          <p className="text-xs text-gray-400">{new Date().toLocaleTimeString()}</p>
                        </div>
                      </div>
                    </div>
                    
                    {/* Email Content */}
                    <div 
                      className="relative min-h-[400px] p-6"
                      style={{
                        backgroundImage: newTemplate.backgroundImageUrl ? `url(${newTemplate.backgroundImageUrl})` : undefined,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundColor: '#f8fafc'
                      }}
                    >
                      {/* Translucent overlay for better text visibility */}
                      {newTemplate.backgroundImageUrl && (
                        <div className="absolute inset-0 bg-black/40" />
                      )}
                      
                      <div className="relative z-10 max-w-2xl mx-auto">
                        {/* Email Header Info */}
                        <div className="mb-6">
                          <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 border border-white/30 mb-4">
                            <p className="text-sm text-gray-600 mb-1">
                              <span className="font-semibold">To:</span> john.doe@example.com
                            </p>
                            <p className="text-sm text-gray-600">
                              <span className="font-semibold">Subject:</span> {newTemplate.subject || 'Email Subject'}
                            </p>
                          </div>
                        </div>
                        
                        {/* Email Body */}
                        <div className="bg-white/90 backdrop-blur-sm rounded-lg p-6 shadow-lg border border-white/30">
                          <div className="prose prose-sm max-w-none">
                            <div 
                              className="text-gray-800 leading-relaxed"
                              dangerouslySetInnerHTML={{
                                __html: newTemplate.body
                                  ? newTemplate.body.replace(/\n/g, '<br />').replace(/{{name}}/g, '<span class="text-neon-purple font-semibold">John Doe</span>')
                                  : 'Email body content will appear here...'
                              }}
                            />
                          </div>
                          
                          {/* Email Footer */}
                          <div className="mt-8 pt-6 border-t border-gray-200">
                            <p className="text-xs text-gray-500 text-center">
                              This email was sent by NebulaMail Executive
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-royal-800/30 rounded-lg p-4 border border-white/5">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 bg-neon-purple rounded-full animate-pulse" />
                      <p className="text-sm text-neon-purple font-semibold">Edit Preview</p>
                    </div>
                    <p className="text-xs text-gray-400">
                      Changes are reflected in real-time. Background images are automatically made translucent for optimal readability.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {showPreview && selectedTemplate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={() => setShowPreview(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-lg shadow-2xl overflow-hidden border border-gray-200 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto"
            >
              {/* Email Header */}
              <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-neon-purple rounded-full flex items-center justify-center text-white font-bold">
                      N
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">NebulaMail</p>
                      <p className="text-sm text-gray-500">noreply@nebula-mail.io</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <button 
                      onClick={() => setShowPreview(false)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              </div>
              
              {/* Email Content */}
              <div 
                className="relative min-h-[500px] p-6"
                style={{
                  backgroundImage: selectedTemplate.previewImage ? `url(${selectedTemplate.previewImage})` : undefined,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  backgroundColor: '#f8fafc'
                }}
              >
                {/* Translucent overlay for better text visibility */}
                {selectedTemplate.previewImage && (
                  <div className="absolute inset-0 bg-black/40" />
                )}
                
                <div className="relative z-10 max-w-2xl mx-auto">
                  {/* Email Header Info */}
                  <div className="mb-6">
                    <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 border border-white/30 mb-4">
                      <p className="text-sm text-gray-600 mb-1">
                        <span className="font-semibold">To:</span> john.doe@example.com
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-semibold">Subject:</span> {selectedTemplate.subject}
                      </p>
                    </div>
                  </div>
                  
                  {/* Email Body */}
                  <div className="bg-white/90 backdrop-blur-sm rounded-lg p-8 shadow-lg border border-white/30">
                    <div className="prose prose-gray max-w-none">
                      <div 
                        className="text-gray-800 leading-relaxed"
                        dangerouslySetInnerHTML={{
                          __html: selectedTemplate.body.replace(/\n/g, '<br />').replace(/{{name}}/g, '<span class="text-neon-purple font-semibold">John Doe</span>')
                        }}
                      />
                    </div>
                    
                    {/* Email Footer */}
                    <div className="mt-8 pt-6 border-t border-gray-200">
                      <p className="text-xs text-gray-500 text-center">
                        This email was sent by NebulaMail Executive
                      </p>
                    </div>
                  </div>
                  
                  {/* Template Info */}
                  <div className="mt-6 bg-royal-900/80 backdrop-blur-sm rounded-lg p-4 border border-white/20">
                    <div className="flex items-center gap-2 mb-3">
                      <h4 className="text-white font-semibold">Template Details</h4>
                    </div>
                    <div className="space-y-2">
                      <p className="text-sm text-gray-300">
                        <span className="text-gray-400">Name:</span> {selectedTemplate.name}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selectedTemplate.tags.map((tag, index) => (
                          <span 
                            key={index}
                            className="px-2 py-1 bg-neon-purple/20 text-neon-purple text-xs rounded-full border border-neon-purple/30"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Template Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-royal-900 border border-white/10 rounded-2xl p-8 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Plus className="w-6 h-6 text-neon-blue" />
                  Create New Template
                </h3>
                <button 
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-white transition-colors text-xl"
                >
                  ✕
                </button>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Form Section */}
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Template Name *</label>
                    <input
                      type="text"
                      value={newTemplate.name}
                      onChange={(e) => setNewTemplate(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Welcome Email Template"
                      className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-neon-blue focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Subject *</label>
                    <input
                      type="text"
                      value={newTemplate.subject}
                      onChange={(e) => setNewTemplate(prev => ({ ...prev, subject: e.target.value }))}
                      placeholder="Welcome to the team, {{name}}!"
                      className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-neon-blue focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Email Body *</label>
                    <textarea
                      value={newTemplate.body}
                      onChange={(e) => setNewTemplate(prev => ({ ...prev, body: e.target.value }))}
                      placeholder="Dear {{name}},&#10;&#10;Welcome to our team! We're excited to have you join us..."
                      rows={8}
                      className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-neon-blue focus:outline-none transition-colors resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Background Image</label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                        id="background-upload"
                      />
                      <label
                        htmlFor="background-upload"
                        className="flex items-center justify-center w-full h-32 border-2 border-dashed border-white/20 rounded-lg cursor-pointer hover:border-neon-blue transition-colors group"
                      >
                        {newTemplate.backgroundImageUrl ? (
                          <img 
                            src={newTemplate.backgroundImageUrl} 
                            alt="Background preview"
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <div className="text-center">
                            <ImageIcon className="w-8 h-8 text-gray-400 mx-auto mb-2 group-hover:text-neon-blue transition-colors" />
                            <p className="text-gray-400 text-sm group-hover:text-neon-blue transition-colors">
                              Click to upload background image
                            </p>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <NeonButton 
                      variant="secondary" 
                      onClick={() => setShowCreateModal(false)}
                      className="flex-1"
                    >
                      Cancel
                    </NeonButton>
                    <NeonButton 
                      variant="primary" 
                      onClick={handleCreateTemplate}
                      icon={<Plus className="w-4 h-4" />}
                      className="flex-1"
                    >
                      Create Template
                    </NeonButton>
                  </div>
                </div>

                {/* Preview Section */}
                <div className="space-y-4">
                  <h4 className="text-lg font-bold text-white">Recipient Preview</h4>
                  
                  {/* Email Client Mockup */}
                  <div className="bg-white rounded-lg shadow-2xl overflow-hidden border border-gray-200">
                    {/* Email Header */}
                    <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-neon-purple rounded-full flex items-center justify-center text-white text-sm font-bold">
                            N
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900">NebulaMail</p>
                            <p className="text-xs text-gray-500">noreply@nebula-mail.io</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-500">{new Date().toLocaleDateString()}</p>
                          <p className="text-xs text-gray-400">{new Date().toLocaleTimeString()}</p>
                        </div>
                      </div>
                    </div>
                    
                    {/* Email Content */}
                    <div 
                      className="relative min-h-[400px] p-6"
                      style={{
                        backgroundImage: newTemplate.backgroundImageUrl ? `url(${newTemplate.backgroundImageUrl})` : undefined,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundColor: '#f8fafc'
                      }}
                    >
                      {/* Translucent overlay for better text visibility */}
                      {newTemplate.backgroundImageUrl && (
                        <div className="absolute inset-0 bg-black/40" />
                      )}
                      
                      <div className="relative z-10 max-w-2xl mx-auto">
                        {/* Email Header Info */}
                        <div className="mb-6">
                          <p className="text-sm text-gray-600 mb-2">
                            <span className="font-semibold">To:</span> john.doe@example.com
                          </p>
                          <p className="text-sm text-gray-600 mb-2">
                            <span className="font-semibold">Subject:</span> {newTemplate.subject || 'Email Subject'}
                          </p>
                        </div>
                        
                        {/* Email Body */}
                        <div 
                          className={`${
                            newTemplate.backgroundImageUrl 
                              ? 'bg-white/90 backdrop-blur-sm border border-white/30' 
                              : 'bg-white border border-gray-200'
                          } rounded-lg p-6 shadow-lg`}
                        >
                          <div className="prose prose-sm max-w-none">
                            <div 
                              className="text-gray-800 leading-relaxed"
                              dangerouslySetInnerHTML={{
                                __html: newTemplate.body
                                  ? newTemplate.body.replace(/\n/g, '<br />').replace(/{{name}}/g, '<span class="text-neon-purple font-semibold">John Doe</span>')
                                  : 'Email body content will appear here...'
                              }}
                            />
                          </div>
                          
                          {/* Email Footer */}
                          <div className="mt-8 pt-6 border-t border-gray-200">
                            <p className="text-xs text-gray-500 text-center">
                              This email was sent by NebulaMail Executive
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-royal-800/30 rounded-lg p-4 border border-white/5">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 bg-neon-blue rounded-full animate-pulse" />
                      <p className="text-sm text-neon-blue font-semibold">Live Preview</p>
                    </div>
                    <p className="text-xs text-gray-400">
                      This preview shows exactly how your recipient will see the email in their inbox. 
                      Background images are automatically made translucent for optimal readability.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Templates;
