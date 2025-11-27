import React, { useState, useEffect } from 'react';
import { GlassCard } from './ui/GlassCard';
import { NeonButton } from './ui/NeonButton';
import { MOCK_CONTACTS } from '../constants';
import { Search, Mail, Calendar, RefreshCw, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Contact } from '../types';
import { supabase } from '../services/supabase';

export const Contacts: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [contacts, setContacts] = useState<Contact[]>(MOCK_CONTACTS);
  const [isLoading, setIsLoading] = useState(false);
  const [isUsingSupabase, setIsUsingSupabase] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newContact, setNewContact] = useState({ full_name: '', email: '', birthday: '' });
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  useEffect(() => {
    const fetchContacts = async () => {
      setIsLoading(true);
      if (supabase) {
        setIsConnected(true);
        try {
          const { data, error } = await supabase
            .from('contacts')
            .select('*')
            .order('full_name', { ascending: true });

          if (error) throw error;

          if (data) {
            // Map Supabase data structure to our frontend type
            const mappedData: Contact[] = data.map(item => ({
              id: item.id,
              name: item.full_name,
              email: item.email,
              birthday: item.birthday,
              role: 'User',
              avatar: '',
              status: 'active'
            }));
            setContacts(mappedData);
            setIsUsingSupabase(true);
          }
        } catch (error) {
          console.error('Error fetching contacts from Supabase:', error);
          // Fallback is already set to MOCK_CONTACTS
        }
      } else {
        setIsConnected(false);
      }
      setIsLoading(false);
    };

    fetchContacts();
  }, []);

  const filteredContacts = contacts.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = (contact: Contact) => {
    setEditingContact(contact);
    setNewContact({
      full_name: contact.name,
      email: contact.email,
      birthday: contact.birthday || ''
    });
    setShowAddModal(true);
  };

  const handleCancel = () => {
    setShowAddModal(false);
    setEditingContact(null);
    setNewContact({ full_name: '', email: '', birthday: '' });
  };

  const addContact = async () => {
    if (!newContact.full_name || !newContact.email || !newContact.birthday) return;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error } = editingContact ? await supabase
        .from('contacts')
        .update({
          full_name: newContact.full_name,
          email: newContact.email,
          birthday: newContact.birthday
        }).eq('id', editingContact.id) :
        await supabase
        .from('contacts')
        .insert({
          user_id: user.id,
          full_name: newContact.full_name,
          email: newContact.email,
          birthday: newContact.birthday
        });
      if (error) throw error;
      setShowAddModal(false);
      setEditingContact(null);
      setNewContact({ full_name: '', email: '', birthday: '' });
      // Refetch contacts
      const { data } = await supabase
        .from('contacts')
        .select('*')
        .order('full_name', { ascending: true });
      if (data) {
        const mappedData: Contact[] = data.map(item => ({
          id: item.id,
          name: item.full_name,
          email: item.email,
          birthday: item.birthday,
          role: 'User',
          avatar: '',
          status: 'active'
        }));
        setContacts(mappedData);
      }
    } catch (error) {
      console.error('Error adding contact:', error);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-white">Personnel Database</h2>
          <div className="flex items-center gap-2 mt-1">
             <p className="text-gray-400 font-tech">Manage your network and automation targets.</p>
             <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'} animate-pulse`} title={isConnected ? "Connected and synced" : "Not connected"}></div>
             <span className={`text-xs font-tech ${isConnected ? 'text-green-400' : 'text-red-400'}`}>
               {isConnected ? "Connected and synced" : "Disconnected"}
             </span>
          </div>
        </div>

        <div className="flex gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search credentials..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-royal-900/50 backdrop-blur-md border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-neon-purple focus:shadow-[0_0_15px_rgba(157,0,255,0.2)] transition-all"
            />
          </div>
          <NeonButton onClick={() => setShowAddModal(true)} icon={<Plus className="w-4 h-4" />}>
            Add Contact
          </NeonButton>
        </div>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center">
          <RefreshCw className="animate-spin text-neon-blue w-8 h-8" />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10 bg-black/20">
                <th className="px-6 py-4 text-left text-sm font-bold text-white">Name</th>
                <th className="px-6 py-4 text-left text-sm font-bold text-white">Email</th>
                <th className="px-6 py-4 text-left text-sm font-bold text-white">Birthday</th>
                <th className="px-6 py-4 text-center text-sm font-bold text-white">Actions</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {filteredContacts.map((contact) => (
                  <motion.tr
                    key={contact.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img src={contact.avatar || `https://ui-avatars.com/api/?name=${contact.name}&background=2d1b4e&color=fff`} alt={contact.name} className="w-10 h-10 rounded-lg object-cover" />
                        <div>
                          <div className="font-semibold text-white">{contact.name}</div>
                          <div className="text-neon-purple text-xs font-tech uppercase">{contact.role}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-300">
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-gray-500" />
                        {contact.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-300">
                      {contact.birthday && (
                        <div className="flex items-center gap-2 text-neon-blue">
                          <Calendar className="w-4 h-4" />
                          {contact.birthday}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex gap-2 justify-center">
                        <button onClick={() => handleEdit(contact)} className="px-3 py-1 bg-white/5 rounded text-xs hover:bg-white/10 transition-colors">Edit</button>
                        <button className="px-3 py-1 bg-royal-700/50 rounded text-xs text-neon-blue hover:bg-royal-700 transition-colors">Message</button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
      
      {!isUsingSupabase && !isLoading && (
        <div className="mt-8 p-4 bg-royal-800/30 rounded-xl border border-white/5 text-center text-gray-400 text-sm">
          Showing demo data. Add <code>SUPABASE_URL</code> and <code>SUPABASE_ANON_KEY</code> to environment variables to connect your live database.
        </div>
      )}

      {/* Add Contact Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
          <GlassCard className="w-full max-w-md relative z-10 p-6">
            <h3 className="text-xl font-bold text-white mb-4">{editingContact ? 'Edit Contact' : 'Add New Contact'}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Full Name</label>
                <input
                  type="text"
                  value={newContact.full_name}
                  onChange={(e) => setNewContact({ ...newContact, full_name: e.target.value })}
                  className="w-full bg-royal-900/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:border-neon-blue focus:outline-none"
                  placeholder="Enter full name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
                <input
                  type="email"
                  value={newContact.email}
                  onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
                  className="w-full bg-royal-900/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:border-neon-blue focus:outline-none"
                  placeholder="Enter email address"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Birthday</label>
                <input
                  type="date"
                  value={newContact.birthday}
                  onChange={(e) => setNewContact({ ...newContact, birthday: e.target.value })}
                  className="w-full bg-royal-900/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:border-neon-blue focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <NeonButton variant="secondary" onClick={() => setShowAddModal(false)}>Cancel</NeonButton>
              <NeonButton variant="primary" onClick={addContact}>Add Contact</NeonButton>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
};
