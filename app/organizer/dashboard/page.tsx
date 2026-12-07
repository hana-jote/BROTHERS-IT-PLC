import Link from 'next/link'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { CalendarDays, ChartNoAxesCombined, CreditCard, Users, Wallet, Ticket, Plus, ArrowUpRight, Building2, Clock3 } from 'lucide-react'
import { SESSION_COOKIE_NAME } from '@/lib/session'
import { apiGetAllWithToken, apiGetWithToken } from '@/lib/api'

type User = { id: number; email: string; first_name: string; last_name: string; phone: string; role: string; organizer_status: string | null; organization_name: string | null }
type Event = { id: number; title: string; status: string; category: string; venue: string; starts_at: string; tickets_available: number; min_price_minor: number | null }
type Staff = { id: number; email: string; first_name: string; last_name: string; role: string; is_active: boolean; assigned_event_ids: number[] }
type Booking = { id: number; reference: string; event_title: string; status: string; total_minor: number; channel: string; buyer_name: string; created_at: string; items: { quantity: number }[] }
type Payout = { id: number; amount_minor: number; status: string; requested_at: string; payout_account_id: number }
type Balance = { available_minor?: number; pending_minor?: number; total_sales_minor?: number; paid_out_minor?: number; [key: string]: unknown }
type Dashboard = { role: string; organizer_status?: string; events_by_status?: Record<string, number>; tickets_sold?: number; balance?: Balance }

const money = (minor = 0) => new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB', maximumFractionDigits: 2 }).format(minor / 100)
const date = (value: string) => new Intl.DateTimeFormat('en-ET', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
const statusClass = (value: string) => value === 'published' || value === 'approved' || value === 'paid' ? 'bg-emerald-50 text-emerald-700' : value === 'pending' || value === 'draft' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'

function Metric({ label, value, icon: Icon, note }: { label: string; value: string; icon: typeof Ticket; note: string }) {
  return <div className="rounded-2xl border border-border bg-card p-5"><div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{label}</p><span className="rounded-xl bg-blue-50 p-2 text-blue-700"><Icon size={18}/></span></div><p className="mt-4 text-2xl font-semibold tracking-tight">{value}</p><p className="mt-1 text-xs text-muted-foreground">{note}</p></div>
}

export default async function OrganizerDashboardPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  if (!token) redirect('/sign-in?next=/organizer/dashboard')

  const user = await apiGetWithToken<User>('auth/me/', token)
  if (!user) redirect('/sign-in?next=/organizer/dashboard')
  if (user.role !== 'organizer') redirect('/')

  const [summary, events, staff, bookings, balance, payouts, accounts] = await Promise.all([
    apiGetWithToken<Dashboard>('dashboard/', token),
    apiGetAllWithToken<Event>('events/?scope=mine', token),
    apiGetAllWithToken<Staff>('organizer/staff/', token),
    apiGetAllWithToken<Booking>('bookings/', token),
    apiGetWithToken<Balance>('organizer/balance/', token),
    apiGetAllWithToken<Payout>('organizer/payouts/', token),
    apiGetAllWithToken<{id:number; bank_name:string; account_name:string; account_number_last4:string}>('organizer/payout-accounts/', token),
  ])

  const allEvents = events ?? []
  const allStaff = staff ?? []
  const allBookings = bookings ?? []
  const allPayouts = payouts ?? []
  const approved = user.organizer_status === 'approved'
  const soldTickets = summary?.tickets_sold ?? 0
  const grossSales = allBookings.filter(item => item.status === 'confirmed').reduce((sum, item) => sum + item.total_minor, 0)
  const activeEvents = allEvents.filter(event => event.status === 'published').length
  const pendingPayouts = allPayouts.filter(item => item.status === 'pending').length
  const balanceValue = balance?.available_minor ?? Number(balance?.available_balance_minor ?? 0)

  return <main className="min-h-screen bg-slate-50">
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div><div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground"><Building2 size={16}/> Organizer workspace</div><h1 className="text-3xl font-semibold tracking-tight">Welcome, {user.first_name || 'Organizer'}</h1><p className="mt-2 text-sm text-muted-foreground">Manage your organization, events, team, ticket sales and payouts.</p></div>
        <div className="flex flex-wrap gap-2"><Link href="/organizers" className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-medium hover:bg-slate-50">Organizer profile</Link><Link href="/events/new" className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"><Plus size={16}/> Create event</Link></div>
      </div>

      {!approved && <section className="mb-7 rounded-2xl border border-amber-200 bg-amber-50 p-5"><div className="flex items-start gap-3"><Clock3 className="mt-0.5 text-amber-700"/><div><h2 className="font-semibold text-amber-900">Your organizer account is {user.organizer_status || 'pending'}</h2><p className="mt-1 text-sm text-amber-800">Your registration is waiting for review. You can view your profile here, but event publishing, staff management and payout requests become available after approval.</p></div></div></section>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Gross ticket sales" value={money(grossSales)} icon={ChartNoAxesCombined} note="Confirmed bookings"/>
        <Metric label="Tickets sold" value={soldTickets.toLocaleString()} icon={Ticket} note="Across your events"/>
        <Metric label="Published events" value={String(activeEvents)} icon={CalendarDays} note={allEvents.length + ' total events'}/>
        <Metric label="Available balance" value={money(balanceValue)} icon={Wallet} note={pendingPayouts + ' payout requests pending'}/>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-2xl border border-border bg-white">
          <div className="flex items-center justify-between border-b border-border p-5"><div><h2 className="font-semibold">Your events</h2><p className="mt-1 text-sm text-muted-foreground">Manage event details and ticket types</p></div><Link href="/events/new" className="text-sm font-medium text-blue-700">Create event <ArrowUpRight className="inline" size={15}/></Link></div>
          {allEvents.length ? <div className="divide-y divide-border">{allEvents.map(event => <div key={event.id} className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"><div className="min-w-0"><p className="truncate font-medium">{event.title}</p><p className="mt-1 text-sm text-muted-foreground">{event.venue} · {date(event.starts_at)}</p><p className="mt-1 text-xs text-muted-foreground">{event.tickets_available ?? 0} tickets available</p></div><div className="flex items-center gap-3"><span className={'rounded-full px-2.5 py-1 text-xs font-medium capitalize ' + statusClass(event.status)}>{event.status}</span><Link href={'/events/' + event.id} className="text-sm font-medium text-blue-700">View</Link></div></div>)}</div> : <div className="p-8 text-center"><CalendarDays className="mx-auto text-slate-400" size={28}/><p className="mt-3 font-medium">No events yet</p><p className="mt-1 text-sm text-muted-foreground">Create your first event to start selling tickets.</p></div>}
        </div>

        <div className="rounded-2xl border border-border bg-white">
          <div className="flex items-center justify-between border-b border-border p-5"><div><h2 className="font-semibold">Organizer profile</h2><p className="mt-1 text-sm text-muted-foreground">Your account information</p></div><Users className="text-slate-400" size={19}/></div>
          <div className="space-y-4 p-5"><div><p className="text-xs text-muted-foreground">Organization</p><p className="mt-1 font-medium">{user.organization_name || 'Not provided'}</p></div><div><p className="text-xs text-muted-foreground">Contact person</p><p className="mt-1 font-medium">{user.first_name} {user.last_name}</p></div><div><p className="text-xs text-muted-foreground">Email</p><p className="mt-1 break-all font-medium">{user.email}</p></div><div><p className="text-xs text-muted-foreground">Phone</p><p className="mt-1 font-medium">{user.phone || 'Not provided'}</p></div><div><p className="text-xs text-muted-foreground">Account status</p><span className={'mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ' + statusClass(user.organizer_status || 'pending')}>{user.organizer_status || 'pending'}</span></div><Link href="/organizers" className="inline-block pt-1 text-sm font-medium text-blue-700">View organizer information <ArrowUpRight className="inline" size={15}/></Link></div>
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-white">
          <div className="flex items-center justify-between border-b border-border p-5"><div><h2 className="font-semibold">Assigned staff</h2><p className="mt-1 text-sm text-muted-foreground">POS and gate-scanning team members</p></div><Users size={19} className="text-slate-400"/></div>
          {allStaff.length ? <div className="divide-y divide-border">{allStaff.map(person => <div key={person.id} className="flex items-center justify-between gap-3 p-4"><div><p className="font-medium">{person.first_name} {person.last_name}</p><p className="text-sm text-muted-foreground">{person.email}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{person.role} · {person.assigned_event_ids.length} assigned events</p></div><span className={'rounded-full px-2.5 py-1 text-xs font-medium ' + (person.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>{person.is_active ? 'Active' : 'Inactive'}</span></div>)}</div> : <p className="p-6 text-sm text-muted-foreground">No staff members have been added yet.</p>}
        </div>
        <div className="rounded-2xl border border-border bg-white">
          <div className="flex items-center justify-between border-b border-border p-5"><div><h2 className="font-semibold">Recent ticket sales</h2><p className="mt-1 text-sm text-muted-foreground">Latest confirmed and pending bookings</p></div><CreditCard size={19} className="text-slate-400"/></div>
          {allBookings.length ? <div className="divide-y divide-border">{allBookings.slice(0,6).map(booking => <div key={booking.id} className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="truncate font-medium">{booking.event_title}</p><p className="mt-1 text-xs text-muted-foreground">{booking.reference} · {booking.channel}</p></div><div className="shrink-0 text-right"><p className="font-medium">{money(booking.total_minor)}</p><span className={'text-xs capitalize ' + (booking.status === 'confirmed' ? 'text-emerald-700' : 'text-amber-700')}>{booking.status}</span></div></div>)}</div> : <p className="p-6 text-sm text-muted-foreground">Your ticket sales will appear here when customers book tickets.</p>}
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-white">
          <div className="flex items-center justify-between border-b border-border p-5"><div><h2 className="font-semibold">Payouts</h2><p className="mt-1 text-sm text-muted-foreground">Track withdrawals and payment accounts</p></div><Wallet size={19} className="text-slate-400"/></div>
          <div className="p-5"><div className="mb-4 flex items-center justify-between"><span className="text-sm text-muted-foreground">Available balance</span><strong className="text-lg">{money(balanceValue)}</strong></div>{allPayouts.length ? <div className="space-y-3">{allPayouts.slice(0,5).map(payout => <div key={payout.id} className="flex items-center justify-between"><div><p className="text-sm font-medium">Payout request #{payout.id}</p><p className="text-xs text-muted-foreground">{date(payout.requested_at)}</p></div><div className="text-right"><p className="text-sm font-medium">{money(payout.amount_minor)}</p><span className={'text-xs capitalize ' + (payout.status === 'paid' ? 'text-emerald-700' : 'text-amber-700')}>{payout.status}</span></div></div>)}</div> : <p className="text-sm text-muted-foreground">No payout requests yet.</p>}<div className="mt-5 border-t border-border pt-4"><p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Saved payout accounts</p>{accounts?.length ? accounts.map(account => <p key={account.id} className="text-sm">{account.bank_name} · •••• {account.account_number_last4}</p>) : <p className="text-sm text-muted-foreground">No bank account added yet.</p>}</div></div>
        </div>
        <div className="rounded-2xl border border-border bg-white p-5"><h2 className="font-semibold">Quick links</h2><p className="mt-1 text-sm text-muted-foreground">Common organizer tasks</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><Link href="/events/new" className="rounded-xl border border-border p-4 hover:border-blue-300 hover:bg-blue-50/40"><Plus className="mb-2 text-blue-700" size={19}/><p className="text-sm font-medium">Create an event</p><p className="mt-1 text-xs text-muted-foreground">Set event details and ticket types</p></Link><Link href="/organizers" className="rounded-xl border border-border p-4 hover:border-blue-300 hover:bg-blue-50/40"><Building2 className="mb-2 text-blue-700" size={19}/><p className="text-sm font-medium">Organizer profile</p><p className="mt-1 text-xs text-muted-foreground">Review your organization details</p></Link><div className="rounded-xl border border-dashed border-border p-4"><Users className="mb-2 text-slate-500" size={19}/><p className="text-sm font-medium">Manage staff</p><p className="mt-1 text-xs text-muted-foreground">Staff can be assigned to your events after approval.</p></div><div className="rounded-xl border border-dashed border-border p-4"><Wallet className="mb-2 text-slate-500" size={19}/><p className="text-sm font-medium">Request payout</p><p className="mt-1 text-xs text-muted-foreground">Payout requests are available for approved organizers.</p></div></div></div>
      </section>
    </div>
  </main>
}
