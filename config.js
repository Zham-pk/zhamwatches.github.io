/* =====================================================================
   ZHAM — configuration (the ONLY file you need to edit to go live)
   ---------------------------------------------------------------------
   1. Create a free Supabase project (see docs/SETUP-GUIDE.md).
   2. Paste the Project URL and the "anon public" key below.
      The anon key is designed to be public — your data is protected by
      the database security rules in supabase/schema.sql.
      NEVER paste the "service_role" key here.
   3. Leave both empty to run the store in DEMO MODE (orders are only
      stored in the visitor's own browser — not for real customers).
   ===================================================================== */
window.ZHAM_CONFIG = {
  SUPABASE_URL: 'https://pbekdkmnfxoynuamvysb.supabase.co',        // e.g. 'https://abcdefghij.supabase.co'
  SUPABASE_ANON_KEY: 'sb_publishable_lR70jNnL5CBn-i35osfJXw_p_XJPuDF',   // e.g. 'eyJhbGciOiJIUzI1NiIsInR5cCI6...'
  SITE_URL: 'https://zham-pk.github.io', // your public address (no trailing slash)
  GA_MEASUREMENT_ID: '',   // optional Google Analytics 4 ID, e.g. 'G-XXXXXXX'

  // Fallback values used only until settings load from the database.
  // The live values are edited in Admin → Settings.
  WHATSAPP_NUMBER: '923043444895',
  CURRENCY: 'Rs'
};
