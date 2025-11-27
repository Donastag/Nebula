import React, { useState, useEffect } from 'react';
import { GlassCard } from './ui/GlassCard';
import { NeonButton } from './ui/NeonButton';
import { supabase } from '../services/supabase';
import { generateEmailTemplate, generateEmailImage } from '../services/geminiService';
import { Sparkles, Plus, Copy, Check, Image as ImageIcon, RefreshCw, Edit, Trash2, Save } from 'lucide-react';
import { motion } from 'framer-motion';

interface Template {
  id: string;
  name: string;
  subject: string;
  body_html: string;
  background_url?: string;
  is_default: boolean;
}

export const Templates: React.FC = () => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [prompt, setPrompt] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [templateSubject, setTemplateSubject] = useState('');
  const [visualPrompt, setVisualPrompt] = useState('');
  const [generateImage, setGenerateImage] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState('');
  const [generatedImage, setGeneratedImage] = useState('');

  const [showAIModal, setShowAIModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('email_templates')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error(error);
    } else {
      setTemplates(data || []);
    }
    setLoading(false);
  };

  const saveTemplate = async () => {
    if (!generatedContent) return;
    const templateData = {
      name: templateName || `${prompt.substring(0, 30)}...`,
      subject: templateSubject || 'Generated Subject',
      body_html: generatedContent,
      background_url: generatedImage || undefined,
      is_default: false,
    };
    const { error } = await supabase
      .from('email_templates')
      .insert(templateData);
    if (error) {
      console.error(error);
    } else {
      setShowAIModal(false);
      fetchTemplates();
      setGeneratedContent('');
      setGeneratedImage('');
      setTemplateName('');
      setTemplateSubject('');
    }
  };

  const updateTemplate = async (id: string, updates: Partial<Template>) => {
    const { error } = await supabase
      .from('email_templates')
      .update(updates)
      .eq('id', id);
    if (!error) {
      fetchTemplates();
      setEditingTemplate(null);
    }
  };

  const deleteTemplate = async (id: string) => {
    const { error } = await supabase
      .from('email_templates')
      .delete()
      .eq('id', id);
    if (!error) {
      fetchTemplates();
    }
  };

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsGenerating(true);
    setGeneratedContent('');
    setGeneratedImage('');

    try {
      // Execute generations in parallel if both are requested
      const tasks: Promise<any>[] = [generateEmailTemplate(prompt)];
      
      if (generateImage) {
        // Use visual prompt if provided, otherwise derive from main prompt
        const imageQuery = visualPrompt || `${prompt} - abstract executive background`;
        tasks.push(generateEmailImage(imageQuery));
      }

      const results = await Promise.all(tasks);
      
      setGeneratedContent(results[0]);
      if (generateImage && results[1]) {
        setGeneratedImage(results[1]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 relative">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-display font-bold text-white">Neural Templates</h2>
          <p className="text-gray-400 font-tech">AI-generated communication patterns.</p>
        </div>
        <NeonButton onClick={() => setShowAIModal(true)} icon={<Sparkles className="w-4 h-4" />}>
          AI Generator
        </NeonButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* New Template Card Placeholder */}
        <motion.div 
          whileHover={{ scale: 1.02 }}
          className="border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center p-8 cursor-pointer hover:border-neon-blue/50 hover:bg-white/5 transition-all group min-h-[300px]"
          onClick={() => setShowAIModal(true)}
        >
          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Plus className="w-8 h-8 text-gray-400 group-hover:text-neon-blue" />
          </div>
          <p className="font-display font-bold text-gray-400 group-hover:text-white">Create New Template</p>
        </motion.div>

        {templates.map((template) => (
          <GlassCard key={template.id} hoverEffect className="group flex flex-col">
            <div className="h-32 bg-gray-900 relative overflow-hidden">
                <img src={template.background_url || 'https://picsum.photos/300/128'} alt={template.name} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                <div className="absolute inset-0 bg-gradient-to-t from-royal-900 to-transparent" />
            </div>
            <div className="p-6 flex-1 flex flex-col">
              <h3 className="text-xl font-bold text-white mb-2">{template.name}</h3>
              <p className="text-sm text-gray-400 font-medium mb-1">Subject: {template.subject}</p>
              <p className="text-sm text-gray-400 line-clamp-2 mb-4 flex-1">{template.body_html}</p>
              <div className="flex justify-between items-center pt-4 border-t border-white/5">
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditingTemplate(template)}
                    className="text-neon-blue hover:underline text-sm"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteTemplate(template.id)}
                    className="text-red-400 hover:underline text-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {template.is_default && <span className="text-xs bg-neon-purple text-black px-2 py-1 rounded">Default</span>}
              </div>
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Edit Template Modal */}
      {editingTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setEditingTemplate(null)} />
          <GlassCard className="w-full max-w-md relative z-10 p-6">
            <h3 className="text-xl font-bold text-white mb-4">Edit Template</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Name</label>
                <input
                  type="text"
                  value={editingTemplate.name}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                  className="w-full bg-royal-900/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:border-neon-blue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Subject</label>
                <input
                  type="text"
                  value={editingTemplate.subject}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, subject: e.target.value })}
                  className="w-full bg-royal-900/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:border-neon-blue focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="is-default"
                  checked={editingTemplate.is_default}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, is_default: e.target.checked })}
                />
                <label htmlFor="is-default" className="text-sm text-gray-300">Set as default template</label>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <NeonButton variant="secondary" onClick={() => setEditingTemplate(null)}>Cancel</NeonButton>
              <NeonButton variant="primary" onClick={() => updateTemplate(editingTemplate.id, editingTemplate)}>Save</NeonButton>
            </div>
          </GlassCard>
        </div>
      )}

      {/* AI Generator Modal */}
      {showAIModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowAIModal(false)} />
          <GlassCard className="w-full max-w-4xl max-h-[90vh] overflow-y-auto relative z-10 p-8 border-neon-purple/30 shadow-[0_0_50px_rgba(157,0,255,0.2)]">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-2xl font-display font-bold flex items-center gap-2">
                <Sparkles className="text-neon-purple" />
                AI Pattern Generator
              </h3>
              <button onClick={() => setShowAIModal(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Input Section */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-gray-300 mb-2">Template Name</label>
                  <input
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                    placeholder="e.g., Invoice Reminder Template"
                    className="w-full bg-royal-900/50 border border-white/10 rounded-xl p-3 text-white focus:border-neon-purple focus:outline-none placeholder-gray-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-300 mb-2">Email Subject</label>
                  <input
                    value={templateSubject}
                    onChange={(e) => setTemplateSubject(e.target.value)}
                    placeholder="e.g., Friendly Reminder: Invoice Due"
                    className="w-full bg-royal-900/50 border border-white/10 rounded-xl p-3 text-white focus:border-neon-purple focus:outline-none placeholder-gray-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-300 mb-2">Message Intent</label>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="e.g., Write a polite but firm reminder about an overdue invoice..."
                    className="w-full h-32 bg-royal-900/50 border border-white/10 rounded-xl p-4 text-white focus:border-neon-purple focus:outline-none resize-none placeholder-gray-600"
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setGenerateImage(!generateImage)}
                      className={`
                        w-12 h-6 rounded-full p-1 transition-colors duration-300 ease-in-out
                        ${generateImage ? 'bg-neon-purple' : 'bg-gray-700'}
                      `}
                    >
                      <div className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform duration-300 ${generateImage ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                    <span className="text-sm font-medium text-gray-300">Generate Background Visual</span>
                  </div>

                  {generateImage && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="overflow-hidden"
                    >
                       <label className="block text-sm font-bold text-gray-300 mb-2">Visual Style (Optional)</label>
                       <div className="relative">
                        <ImageIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          value={visualPrompt}
                          onChange={(e) => setVisualPrompt(e.target.value)}
                          placeholder="e.g., Abstract geometric shapes, royal purple and dark blue gradient..."
                          className="w-full bg-royal-900/50 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-neon-blue focus:outline-none"
                        />
                       </div>
                    </motion.div>
                  )}
                </div>

                <div className="pt-4">
                   <NeonButton
                      onClick={handleGenerate}
                      loading={isGenerating}
                      disabled={!prompt}
                      className="w-full"
                  >
                    {isGenerating ? 'Processing...' : generatedContent ? 'Regenerate Assets' : 'Generate Assets'}
                  </NeonButton>
                </div>
              </div>

              {/* Preview Section */}
              <div className="bg-black/20 rounded-2xl border border-white/10 p-6 flex flex-col gap-6 min-h-[400px]">
                {/* Image Preview */}
                {generateImage && (
                  <div className="w-full aspect-video bg-black/40 rounded-xl border border-white/5 overflow-hidden relative flex items-center justify-center group">
                    {generatedImage ? (
                      <>
                        <img src={generatedImage} alt="Generated Background" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <button className="text-white text-sm font-bold">Save Image</button>
                        </div>
                      </>
                    ) : (
                       <div className="text-gray-600 flex flex-col items-center gap-2">
                         {isGenerating ? <RefreshCw className="animate-spin w-8 h-8 text-neon-blue" /> : <ImageIcon className="w-8 h-8" />}
                         <span className="text-xs font-tech uppercase tracking-wider">{isGenerating ? 'Rendering Pixels...' : 'No Image Generated'}</span>
                       </div>
                    )}
                  </div>
                )}

                {/* Text Preview */}
                <div className="flex-1 bg-royal-900/30 rounded-xl p-4 border border-white/5 relative group">
                  {generatedContent ? (
                    <>
                       <pre className="text-sm text-gray-300 whitespace-pre-wrap font-sans leading-relaxed">{generatedContent}</pre>
                       <button
                        className="absolute top-2 right-2 p-2 bg-white/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/20"
                        title="Copy to Clipboard"
                        onClick={() => navigator.clipboard.writeText(generatedContent)}
                      >
                        <Copy className="w-4 h-4 text-white" />
                      </button>
                    </>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-gray-600">
                      {isGenerating ? (
                        <div className="flex flex-col items-center gap-2">
                           <RefreshCw className="animate-spin w-6 h-6 text-neon-purple" />
                           <span className="text-xs font-tech uppercase tracking-wider">Drafting Content...</span>
                        </div>
                      ) : (
                        <span className="text-sm">Enter a prompt to begin generation</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-4 mt-8 pt-6 border-t border-white/10">
              <NeonButton variant="secondary" onClick={() => setShowAIModal(false)}>Discard</NeonButton>
              <NeonButton variant="primary" disabled={!generatedContent} onClick={saveTemplate}>Save Template</NeonButton>
            </div>
          </GlassCard>
        </div>
      )}
      </div>

      {/* AI Generator Modal */}
      {showAIModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowAIModal(false)} />
          <GlassCard className="w-full max-w-4xl max-h-[90vh] overflow-y-auto relative z-10 p-8 border-neon-purple/30 shadow-[0_0_50px_rgba(157,0,255,0.2)]">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-2xl font-display font-bold flex items-center gap-2">
                <Sparkles className="text-neon-purple" />
                AI Pattern Generator
              </h3>
              <button onClick={() => setShowAIModal(false)} className="text-gray-400 hover:text-white">✕</button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Input Section */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-gray-300 mb-2">Message Intent</label>
                  <textarea 
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="e.g., Write a polite but firm reminder about an overdue invoice..."
                    className="w-full h-32 bg-royal-900/50 border border-white/10 rounded-xl p-4 text-white focus:border-neon-purple focus:outline-none resize-none placeholder-gray-600"
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => setGenerateImage(!generateImage)}
                      className={`
                        w-12 h-6 rounded-full p-1 transition-colors duration-300 ease-in-out
                        ${generateImage ? 'bg-neon-purple' : 'bg-gray-700'}
                      `}
                    >
                      <div className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform duration-300 ${generateImage ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                    <span className="text-sm font-medium text-gray-300">Generate Background Visual</span>
                  </div>

                  {generateImage && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="overflow-hidden"
                    >
                       <label className="block text-sm font-bold text-gray-300 mb-2">Visual Style (Optional)</label>
                       <div className="relative">
                        <ImageIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input 
                          type="text" 
                          value={visualPrompt}
                          onChange={(e) => setVisualPrompt(e.target.value)}
                          placeholder="e.g., Abstract geometric shapes, royal purple and dark blue gradient..."
                          className="w-full bg-royal-900/50 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:border-neon-blue focus:outline-none"
                        />
                       </div>
                    </motion.div>
                  )}
                </div>

                <div className="pt-4">
                   <NeonButton 
                      onClick={handleGenerate} 
                      loading={isGenerating}
                      disabled={!prompt}
                      className="w-full"
                  >
                    {isGenerating ? 'Processing...' : generatedContent ? 'Regenerate Assets' : 'Generate Assets'}
                  </NeonButton>
                </div>
              </div>

              {/* Preview Section */}
              <div className="bg-black/20 rounded-2xl border border-white/10 p-6 flex flex-col gap-6 min-h-[400px]">
                {/* Image Preview */}
                {generateImage && (
                  <div className="w-full aspect-video bg-black/40 rounded-xl border border-white/5 overflow-hidden relative flex items-center justify-center group">
                    {generatedImage ? (
                      <>
                        <img src={generatedImage} alt="Generated Background" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <NeonButton variant="secondary" icon={<Copy className="w-4 h-4" />}>Save Image</NeonButton>
                        </div>
                      </>
                    ) : (
                       <div className="text-gray-600 flex flex-col items-center gap-2">
                         {isGenerating ? <RefreshCw className="animate-spin w-8 h-8 text-neon-blue" /> : <ImageIcon className="w-8 h-8" />}
                         <span className="text-xs font-tech uppercase tracking-wider">{isGenerating ? 'Rendering Pixels...' : 'No Image Generated'}</span>
                       </div>
                    )}
                  </div>
                )}

                {/* Text Preview */}
                <div className="flex-1 bg-royal-900/30 rounded-xl p-4 border border-white/5 relative group">
                  {generatedContent ? (
                    <>
                       <pre className="text-sm text-gray-300 whitespace-pre-wrap font-sans leading-relaxed">{generatedContent}</pre>
                       <button 
                        className="absolute top-2 right-2 p-2 bg-white/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/20"
                        title="Copy to Clipboard"
                        onClick={() => navigator.clipboard.writeText(generatedContent)}
                      >
                        <Copy className="w-4 h-4 text-white" />
                      </button>
                    </>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-gray-600">
                      {isGenerating ? (
                        <div className="flex flex-col items-center gap-2">
                           <RefreshCw className="animate-spin w-6 h-6 text-neon-purple" />
                           <span className="text-xs font-tech uppercase tracking-wider">Drafting Content...</span>
                        </div>
                      ) : (
                        <span className="text-sm">Enter a prompt to begin generation</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-4 mt-8 pt-6 border-t border-white/10">
              <NeonButton variant="secondary" onClick={() => setShowAIModal(false)}>Discard</NeonButton>
              <NeonButton variant="primary" disabled={!generatedContent}>Save Template</NeonButton>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
};
