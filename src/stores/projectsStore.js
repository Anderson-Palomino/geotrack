import { create } from 'zustand'
import { supabase } from '../lib/supabase'

export const useProjectsStore = create((set, get) => ({
  projects:    [],
  isLoading:   false,
  isFormOpen:  false,
  editingProject: null,

  get activeProjects() {
    return get().projects.filter(p => p.status === 'active')
  },

  async fetchProjects() {
    set({ isLoading: true })
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .neq('status', 'archived')
      .order('created_at', { ascending: false })
    if (!error) set({ projects: data ?? [] })
    set({ isLoading: false })
  },

  openCreateForm()          { set({ isFormOpen: true,  editingProject: null }) },
  openEditForm(project)     { set({ isFormOpen: true,  editingProject: project }) },
  closeForm()               { set({ isFormOpen: false, editingProject: null }) },

  async saveProject(data) {
    const { editingProject } = get()
    if (editingProject) {
      await supabase.from('projects').update(data).eq('id', editingProject.id)
    } else {
      await supabase.from('projects').insert(data)
    }
    await get().fetchProjects()
    set({ isFormOpen: false, editingProject: null })
  },

  async archiveProject(id) {
    await supabase.from('projects').update({ status: 'archived' }).eq('id', id)
    set(s => ({ projects: s.projects.filter(p => p.id !== id) }))
  },
}))
