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
    const { operator_id, pin } = await req.json()

    if (!operator_id || !pin) {
      return Response.json({ success: false, message: 'Datos incompletos' }, { headers: corsHeaders, status: 400 })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // Verificar PIN con pgcrypto
    const { data, error } = await supabase
      .rpc('verify_operator_pin', { p_operator_id: operator_id, p_pin: pin })

    if (error) throw error

    if (!data) {
      return Response.json({ success: false, message: 'PIN incorrecto' }, { headers: corsHeaders })
    }

    // Obtener datos del operador (sin el pin_hash)
    const { data: operator } = await supabase
      .from('operators')
      .select('id, name, display_name, role, color_index')
      .eq('id', operator_id)
      .single()

    // Actualizar last_seen_at
    await supabase
      .from('operators')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', operator_id)

    return Response.json({ success: true, operator }, { headers: corsHeaders })

  } catch (err) {
    return Response.json({ success: false, message: err.message }, { headers: corsHeaders, status: 500 })
  }
})
