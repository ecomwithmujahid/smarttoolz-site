export default function SetupRequired({ what }: { what: string }) {
  return <div className="card p-8 text-center max-w-xl mx-auto">
    <div className="text-4xl mb-3">⚙️</div>
    <h2 className="font-extrabold text-xl">Setup required</h2>
    <p className="muted text-sm mt-2">{what} will show real data once Supabase is connected with
      NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel, and the schema in
      supabase/schema.sql is applied. No fake data is shown here.</p>
  </div>;
}
