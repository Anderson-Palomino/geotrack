import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { operator_id, timer_id } = await req.json()

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // Obtener timer activo
    const { data: timer } = await supabase
      .from('active_timers')
      .select('*')
      .eq('id', timer_id)
      .eq('operator_id', operator_id)
      .single()

    if (!timer) {
      return Response.json({ success: false, message: 'Timer no encontrado' }, { headers: corsHeaders, status: 404 })
    }

    // Calcular horas totales
    const accumulated = timer.accumulated_seconds ?? 0
    const extra = timer.paused_at
      ? 0
      : Math.floor((Date.now() - new Date(timer.started_at).getTime()) / 1000)
    const totalSeconds = accumulated + extra
    const hours        = parseFloat((totalSeconds / 3600).toFixed(2))

    if (hours < 0.01) {
      await supabase.from('active_timers').delete().eq('id', timer_id)
      return Response.json({ success: true, hours: 0 }, { headers: corsHeaders })
    }

    const today = new Date().toISOString().split('T')[0]

    // Upsert en time_entries (suma si ya existe entrada del día)
    const { data: existing } = await supabase
      .from('time_entries')
      .select('id, hours')
      .eq('operator_id', operator_id)
      .eq('project_id', timer.project_id)
      .eq('date', today)
      .maybeSingle()

    if (existing) {
      await supabase
        .from('time_entries')
        .update({ hours: parseFloat((Number(existing.hours) + hours).toFixed(2)), entry_type: 'timer', updated_at: new Date().toISOString() })
        .eq('id', existing.id)
    } else {
      await supabase
        .from('time_entries')
        .insert({ operator_id, project_id: timer.project_id, date: today, hours, entry_type: 'timer' })
    }

    // Eliminar timer activo
    await supabase.from('active_timers').delete().eq('id', timer_id)

    return Response.json({ success: true, hours }, { headers: corsHeaders })

  } catch (err) {
    return Response.json({ success: false, message: err.message }, { headers: corsHeaders, status: 500 })
  }
})
