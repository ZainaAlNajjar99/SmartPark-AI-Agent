import React, { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  Activity, ArrowLeft, ArrowUpLeft, ArrowUpRight, Bell, Bot, Building2, CalendarCheck,
  CalendarDays, CarFront, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, Clock3, CreditCard, Filter, Gauge, GraduationCap, Home, Hospital, Layers,
  LayoutDashboard, LocateFixed, LogOut, MapPin, MapPinned, Menu, MessageCircle, Navigation,
  Plane, Plus, Search, Send, Settings, ShieldCheck, SlidersHorizontal, Sparkles, Ticket,
  TrendingUp, UserRound, WalletCards, X, Zap
} from "lucide-react";
import { sendChatMessage, getBookings, createBooking as createRemoteBooking, cancelBooking as cancelRemoteBooking, isBackendConfigured } from "./api";
import { createFloorSlots, formatNumber, locations } from "./data";

const navGroups = [
  { label: "القائمة الرئيسية", items: [
    { id: "home", label: "نظرة عامة", icon: LayoutDashboard },
    { id: "locations", label: "استكشف المواقع", icon: MapPinned },
    { id: "map", label: "خريطة المواقف", icon: Layers },
    { id: "bookings", label: "حجوزاتي", icon: CalendarCheck, count: true },
  ]},
  { label: "Smart services", items: [
    { id: "assistant", label: "المساعد الذكي", icon: Bot, ai: true },
    { id: "analytics", label: "التحليلات", icon: Activity },
  ]},
];

const categoryOptions = ["الكل", "مول تجاري", "مطار", "جامعة", "مستشفى"];
const floorLabels = { B2: "الطابق السفلي الثاني", B1: "الطابق السفلي الأول", G: "الطابق الأرضي", P1: "الطابق الأول", P2: "الطابق الثاني", P3: "الطابق الثالث", P4: "الطابق الرابع" };
const readBookings = () => { try { return JSON.parse(localStorage.getItem("smartpark-bookings") || "[]"); } catch { return []; } };

function Brand() {
  return <div className="brand-lockup"><div className="brand-symbol"><span/><span/><span/></div><div className="brand-word">smart<span>park</span><b>AI</b></div></div>;
}

function Sidebar({ page, onNavigate, bookingsCount, mobileOpen, setMobileOpen }) {
  return <>
    {mobileOpen && <button className="sidebar-scrim" onClick={() => setMobileOpen(false)} aria-label="إغلاق القائمة"/>}
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <div className="sidebar-brand"><Brand/><button className="sidebar-close" onClick={() => setMobileOpen(false)}><X size={18}/></button></div>
      <div className="workspace-switch"><div className="workspace-icon"><Building2 size={17}/></div><div><strong>SmartPark Network</strong><small>مساحة العمل الرئيسية</small></div><ChevronDown size={15}/></div>
      <div className="sidebar-scroll">
        {navGroups.map(group => <div className="nav-group" key={group.label}>
          <div className="nav-caption">{group.label}</div>
          {group.items.map(item => {
            const Icon = item.icon;
            return <button key={item.id} className={`nav-item ${page === item.id ? "nav-active" : ""}`} onClick={() => { onNavigate(item.id); setMobileOpen(false); }}>
              <Icon size={18}/><span>{item.label}</span>{item.ai && <span className="nav-ai">AI</span>}{item.count && bookingsCount > 0 && <span className="nav-count">{bookingsCount}</span>}
            </button>;
          })}
        </div>)}
        <div className="nav-group"><div className="nav-caption">الحساب</div>
          <button className={`nav-item ${page === "profile" ? "nav-active" : ""}`} onClick={() => { onNavigate("profile"); setMobileOpen(false); }}><UserRound size={18}/><span>الملف الشخصي</span></button>
          <button className="nav-item" onClick={() => { onNavigate("settings"); setMobileOpen(false); }}><Settings size={18}/><span>الإعدادات</span></button>
        </div>
      </div>
      <div className="sidebar-bottom">
        <div className="support-card"><div className="support-icon"><CircleHelp size={17}/></div><strong>تحتاج إلى مساعدة؟</strong><p>فريق SmartPark جاهز لمساعدتك.</p><button onClick={() => onNavigate("assistant")}>تواصل مع الدعم <ArrowUpLeft size={13}/></button></div>
        <div className="sidebar-user"><div className="user-avatar">SP</div><div className="user-copy"><strong>مستخدم SmartPark</strong><small>حساب تجريبي</small></div><button title="تسجيل الخروج"><LogOut size={16}/></button></div>
      </div>
    </aside>
  </>;
}

function Topbar({ title, onMenu, onNavigate, query, setQuery }) {
  return <header className="topbar">
    <button className="mobile-menu-btn" onClick={onMenu} aria-label="فتح القائمة"><Menu size={21}/></button>
    <div className="topbar-title"><span>SmartPark</span><ChevronLeft size={14}/><strong>{title}</strong></div>
    <div className="topbar-actions">
      <label className="global-search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="ابحث عن مول أو موقف..."/><kbd>⌘ K</kbd></label>
      <button className="top-icon" aria-label="الإشعارات"><Bell size={18}/><i/></button>
      <button className="top-user" onClick={() => onNavigate("profile")}><span className="user-avatar small">SP</span><span>حسابي</span><ChevronDown size={14}/></button>
    </div>
  </header>;
}

function PageHeading({ eyebrow, title, description, action, onAction }) {
  return <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/>{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action && <button className="button button-primary" onClick={onAction}>{action}<ArrowUpLeft size={16}/></button>}</div>;
}

function StatCard({ icon: Icon, label, value, detail, trend, tone = "mint" }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-foot"><span className="stat-detail">{detail}</span>{trend && <span className="stat-trend"><TrendingUp size={12}/>{trend}</span>}</div></div>;
}

function LocationCard({ location, onOpen }) {
  const percent = Math.round(location.available / location.spaces * 100);
  return <article className="location-card">
    <div className="location-photo" style={{ backgroundImage: `linear-gradient(180deg,rgba(8,12,10,.03),rgba(8,12,10,.72)),url("${location.image}")` }}>
      <span className="photo-type">{location.type}</span><button className="favorite-btn" aria-label="إضافة للمفضلة">♡</button>
      <div className="photo-location"><MapPin size={13}/>{location.city} · {location.area}</div>
    </div>
    <div className="location-card-body"><div className="location-title-row"><div><h3>{location.name}</h3><span>{location.nameEn}</span></div><div className="rating">★ {location.rating}</div></div>
      <div className="location-meta"><span><CarFront size={14}/>{formatNumber(location.spaces)} موقف</span><span><Clock3 size={14}/>{location.distance}</span><span><WalletCards size={14}/>{location.price} ج / ساعة</span></div>
      <div className="availability-line"><div><span>المتاح الآن <b>{formatNumber(location.available)}</b></span><small>{percent}% متاح</small></div><div className="progress-track"><i style={{ width: `${percent}%` }}/></div></div>
      <div className="location-tags">{location.tags.slice(0, 2).map(tag => <span key={tag}>{tag}</span>)}</div>
      <button className="location-open" onClick={() => onOpen(location)}>عرض المواقف <ArrowLeft size={15}/></button>
    </div>
  </article>;
}

function HomePage({ onNavigate, onSelectLocation, bookingsCount }) {
  const featured = locations.filter(location => location.featured).slice(0, 3);
  const totalSpaces = locations.reduce((sum, item) => sum + item.spaces, 0);
  const totalAvailable = locations.reduce((sum, item) => sum + item.available, 0);
  return <div className="page-content">
    <div className="welcome-row"><div><div className="welcome-date"><span className="live-pulse"/> الخميس، 10 ديسمبر 2026 <span className="date-divider">/</span> القاهرة، مصر</div><h1>أهلاً بك في <span>SmartPark.</span></h1><p>كل مواقفك، وجهاتك، وحجوزاتك في تجربة واحدة أكثر ذكاءً.</p></div><button className="button button-ghost" onClick={() => onNavigate("assistant")}><Bot size={16}/> اسأل المساعد الذكي</button></div>

    <section className="hero-banner"><div className="hero-image"/><div className="hero-shade"/><div className="hero-content"><div className="hero-kicker"><Sparkles size={14}/> PARKING, REIMAGINED</div><h2>وصلت لوجهتك.<br/><span>موقفك جاهز.</span></h2><p>اكتشف المواقف المتاحة حولك، قارن الخيارات، واحجز مكانك قبل الوصول.</p><div className="hero-actions"><button className="button button-primary" onClick={() => onNavigate("locations")}>استكشف المواقف <ArrowUpLeft size={16}/></button><button className="button button-light-outline" onClick={() => onNavigate("map")}><MapPinned size={16}/> افتح الخريطة</button></div></div><div className="hero-floating-stat"><div className="floating-stat-icon"><Zap size={16}/></div><div><strong>{formatNumber(totalAvailable)}</strong><small>موقف متاح عبر الشبكة</small></div><span className="floating-live">LIVE DEMO</span></div><div className="hero-image-credit">صورة فوتوغرافية · Pexels</div></section>

    <div className="stats-grid"><StatCard icon={ParkingSquareIcon} label="إجمالي المواقف" value={formatNumber(totalSpaces)} detail="عبر المواقع التجريبية" trend="شبكة متعددة"/><StatCard icon={CheckCircle2} label="المواقف المتاحة" value={formatNumber(totalAvailable)} detail="بيانات توضيحية" trend={`${Math.round(totalAvailable / totalSpaces * 100)}% من السعة`} tone="green"/><StatCard icon={MapPinned} label="المواقع المتصلة" value={formatNumber(locations.length)} detail="مولات وخدمات متنوعة" trend="قابلة للتوسع" tone="blue"/><StatCard icon={CalendarCheck} label="حجوزاتي" value={formatNumber(bookingsCount)} detail="حجوزات هذا الحساب" trend="محفوظة محلياً" tone="purple"/></div>

    <section className="section-block"><div className="section-head"><div><div className="eyebrow">DISCOVER PLACES</div><h2>وجهات مختارة لك</h2><p>ابدأ من أشهر المواقع ضمن شبكة SmartPark التجريبية.</p></div><button className="text-link" onClick={() => onNavigate("locations")}>عرض كل المواقع <ArrowLeft size={15}/></button></div><div className="locations-grid home-locations">{featured.map(location => <LocationCard key={location.id} location={location} onOpen={onSelectLocation}/>)}</div></section>

    <section className="home-bottom-grid"><div className="wide-panel occupancy-panel"><div className="panel-head"><div><div className="eyebrow">NETWORK PULSE</div><h3>حالة الإشغال عبر الشبكة</h3></div><span className="demo-status"><i/> بيانات تجريبية</span></div><div className="occupancy-main"><div className="occupancy-ring"><div><strong>{Math.round((totalSpaces - totalAvailable) / totalSpaces * 100)}%</strong><small>نسبة الإشغال</small></div></div><div className="occupancy-legend"><div><i className="dot-available"/><span>متاح</span><b>{formatNumber(totalAvailable)}</b></div><div><i className="dot-occupied"/><span>مشغول</span><b>{formatNumber(totalSpaces - totalAvailable)}</b></div><div><i className="dot-reserved"/><span>محجوز</span><b>—</b></div></div></div><div className="occupancy-note"><ShieldCheck size={14}/> الأرقام المعروضة لأغراض تجربة الواجهة وليست بيانات حساسات مباشرة.</div></div>
      <div className="wide-panel assistant-promo"><div className="assistant-promo-icon"><Bot size={22}/><span/></div><div className="eyebrow">YOUR SMART COMPANION</div><h3>خلّي المساعد<br/>يلاقي لك موقفك.</h3><p>اكتب وجهتك ووقت وصولك، وسيقترح عليك الخيارات المناسبة.</p><button className="button button-primary" onClick={() => onNavigate("assistant")}>ابدأ المحادثة <ArrowUpLeft size={15}/></button><div className="assistant-promo-glow"/></div></section>
  </div>;
}

function ParkingSquareIcon({ size = 19, ...props }) { return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/></svg>; }

function LocationsPage({ onSelectLocation, globalQuery }) {
  const [category, setCategory] = useState("الكل");
  const [city, setCity] = useState("كل المدن");
  const [sort, setSort] = useState("recommended");
  const filtered = useMemo(() => {
    let list = locations.filter(location => (category === "الكل" || location.type === category) && (city === "كل المدن" || location.city === city));
    if (globalQuery.trim()) list = list.filter(location => `${location.name} ${location.nameEn} ${location.city} ${location.area}`.toLowerCase().includes(globalQuery.toLowerCase()));
    if (sort === "available") list = [...list].sort((a, b) => b.available - a.available);
    if (sort === "price") list = [...list].sort((a, b) => a.price - b.price);
    return list;
  }, [category, city, sort, globalQuery]);
  const cities = ["كل المدن", ...new Set(locations.map(item => item.city))];
  return <div className="page-content"><PageHeading eyebrow="EXPLORE NETWORK" title="استكشف المواقف" description="اعثر على موقعك القادم، وتعرّف على السعة والتوفر والخدمات في كل وجهة." action="افتح خريطة الشبكة" onAction={() => onSelectLocation(locations[0])}/>
    <div className="explore-toolbar"><div className="category-tabs">{categoryOptions.map(option => <button key={option} className={category === option ? "tab-active" : ""} onClick={() => setCategory(option)}>{option}</button>)}</div><div className="toolbar-filters"><label><MapPin size={15}/><select value={city} onChange={e => setCity(e.target.value)}>{cities.map(value => <option key={value}>{value}</option>)}</select><ChevronDown size={13}/></label><label><SlidersHorizontal size={15}/><select value={sort} onChange={e => setSort(e.target.value)}><option value="recommended">الأقرب / المقترح</option><option value="available">الأكثر توافراً</option><option value="price">السعر الأقل</option></select><ChevronDown size={13}/></label></div></div>
    <div className="results-row"><span>نعرض <b>{formatNumber(filtered.length)}</b> من {formatNumber(locations.length)} مواقع</span><span><i className="live-pulse"/> بيانات تجريبية</span></div>
    {filtered.length ? <div className="locations-grid">{filtered.map(location => <LocationCard key={location.id} location={location} onOpen={onSelectLocation}/>)}</div> : <div className="empty-state"><Search size={28}/><h3>لم نعثر على نتائج</h3><p>جرّب تغيير كلمة البحث أو الفلاتر.</p></div>}
  </div>;
}

function ParkingMap({ selectedLocation, setSelectedLocation, selectedFloor, setSelectedFloor, selectedSlot, setSelectedSlot, onBook }) {
  const slots = useMemo(() => createFloorSlots(selectedLocation.id, selectedFloor), [selectedLocation.id, selectedFloor]);
  const counts = useMemo(() => slots.reduce((acc, slot) => { acc[slot.status] += 1; return acc; }, { available: 0, occupied: 0, reserved: 0 }), [slots]);
  const [zoneFilter, setZoneFilter] = useState("الكل");
  return <div className="page-content"><PageHeading eyebrow="INTERACTIVE PARKING MAP" title="خريطة المواقف" description="استعرض الطوابق والمناطق، واختر موقفاً متاحاً من المخطط التوضيحي الواسع."/>
    <div className="map-toolbar"><label className="map-location-select"><Building2 size={17}/><select value={selectedLocation.id} onChange={e => { const next = locations.find(item => item.id === e.target.value); setSelectedLocation(next); setSelectedFloor(next.floors[0]); setSelectedSlot(null); }}>{locations.map(item => <option key={item.id} value={item.id}>{item.name} — {item.city}</option>)}</select><ChevronDown size={15}/></label><div className="floor-tabs">{selectedLocation.floors.map(floor => <button key={floor} className={selectedFloor === floor ? "floor-active" : ""} onClick={() => { setSelectedFloor(floor); setSelectedSlot(null); }}>{floor}</button>)}</div><span className="map-updated"><i/> عرض توضيحي · ليس بثاً مباشراً</span></div>
    <div className="map-summary-grid"><div className="map-summary-card"><span className="map-summary-icon available-icon"><CheckCircle2 size={17}/></span><div><small>متاح للاختيار</small><strong>{formatNumber(counts.available)}</strong></div></div><div className="map-summary-card"><span className="map-summary-icon occupied-icon"><CarFront size={17}/></span><div><small>مشغول</small><strong>{formatNumber(counts.occupied)}</strong></div></div><div className="map-summary-card"><span className="map-summary-icon reserved-icon"><CalendarCheck size={17}/></span><div><small>محجوز</small><strong>{formatNumber(counts.reserved)}</strong></div></div><div className="map-summary-card"><span className="map-summary-icon total-icon"><ParkingSquareIcon/></span><div><small>إجمالي مخطط الطابق</small><strong>72</strong></div></div></div>
    <div className="map-workspace"><div className="map-canvas-panel"><div className="map-canvas-header"><div><span className="small-overline">{selectedLocation.nameEn.toUpperCase()}</span><h3>{floorLabels[selectedFloor] || selectedFloor} <span>· {selectedFloor}</span></h3></div><div className="map-header-actions"><button onClick={() => setZoneFilter("الكل")} className={zoneFilter === "الكل" ? "filter-active" : ""}>كل المناطق</button><button onClick={() => setZoneFilter("A")} className={zoneFilter === "A" ? "filter-active" : ""}>A</button><button onClick={() => setZoneFilter("B")} className={zoneFilter === "B" ? "filter-active" : ""}>B</button><button onClick={() => setZoneFilter("C")} className={zoneFilter === "C" ? "filter-active" : ""}>C</button></div></div>
      <div className="map-plan"><div className="plan-entrance"><Navigation size={15}/> المدخل الرئيسي <span>←</span></div><div className="drive-lane"><span>مسار حركة السيارات</span><span className="lane-arrows">↔　↔　↔　↔　↔</span></div>
        { ["A", "B", "C"].filter(zone => zoneFilter === "الكل" || zoneFilter === zone).map(zone => <div className="parking-zone" key={zone}><div className="zone-heading"><span className="zone-letter">{zone}</span><div><strong>ZONE {zone}</strong><small>منطقة {zone === "A" ? "المدخل الشمالي" : zone === "B" ? "المنتصف" : "المدخل الجنوبي"}</small></div><span className="zone-count">{slots.filter(slot => slot.zone === zone && slot.status === "available").length} متاح</span></div><div className="slots-grid">{slots.filter(slot => slot.zone === zone).map(slot => <button key={slot.id} disabled={slot.status !== "available"} onClick={() => setSelectedSlot(slot)} className={`parking-slot slot-${slot.status} ${selectedSlot?.id === slot.id ? "slot-selected" : ""}`} title={`${slot.id} · ${slot.status === "available" ? "متاح" : slot.status === "occupied" ? "مشغول" : "محجوز"}`}><span>{slot.status === "occupied" ? <CarFront size={13}/> : slot.status === "reserved" ? <CalendarCheck size={12}/> : selectedSlot?.id === slot.id ? <Check size={13}/> : slot.number}</span><small>{slot.id}</small></button>)}</div></div>)}
        <div className="drive-lane bottom-lane"><span>مسار خروج السيارات</span><span className="lane-arrows">↔　↔　↔　↔　↔</span></div><div className="plan-exit"><ArrowUpLeft size={14}/> بوابة الخروج</div>
      </div>
      <div className="map-legend"><span><i className="legend-available"/> متاح</span><span><i className="legend-occupied"/> مشغول</span><span><i className="legend-reserved"/> محجوز</span><span><i className="legend-picked"/> اختيارك</span></div>
      <div className="map-footnote"><ShieldCheck size={14}/> مخطط تفاعلي تجريبي. ستُستبدل الحالات ببيانات الحساسات عند ربط الأجهزة والـ Backend.</div>
    </div><aside className="map-side-panel"><div className="side-photo" style={{ backgroundImage: `linear-gradient(180deg,transparent,rgba(9,13,11,.7)),url("${selectedLocation.parkingImage}")` }}><span className="photo-type">{selectedLocation.type}</span><div><h3>{selectedLocation.name}</h3><p><MapPin size={13}/>{selectedLocation.address}</p></div></div><div className="side-panel-body"><div className="side-info-row"><span>الموقع</span><strong>{selectedLocation.city}</strong></div><div className="side-info-row"><span>سعر الساعة</span><strong>{selectedLocation.price} جنيه</strong></div><div className="side-info-row"><span>الطابق</span><strong>{floorLabels[selectedFloor] || selectedFloor}</strong></div><div className="selected-slot-card">{selectedSlot ? <><div className="selected-slot-head"><CheckCircle2 size={17}/><strong>تم اختيار موقف</strong></div><div className="selected-slot-number">{selectedSlot.id}</div><small>المنطقة {selectedSlot.zone} · موقف متاح</small><button className="button button-primary full-button" onClick={onBook}>احجز هذا الموقف <ArrowUpLeft size={15}/></button></> : <><div className="select-placeholder-icon"><LocateFixed size={21}/></div><strong>اختر موقفك من الخريطة</strong><p>اضغط على أي مساحة خضراء متاحة لعرض تفاصيلها وبدء الحجز.</p></>}</div><div className="side-help"><Bot size={17}/><span>تحتاج مساعدة في الاختيار؟</span><button onClick={() => window.dispatchEvent(new CustomEvent("smartpark:navigate", { detail: "assistant" }))}>اسأل المساعد</button></div></div></aside></div>
  </div>;
}

function BookingModal({ location, slot, onClose, onConfirm }) {
  const [duration, setDuration] = useState("2");
  const [date, setDate] = useState("2026-12-10");
  const [time, setTime] = useState("18:00");
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><div className="booking-modal"><button className="modal-close" onClick={onClose}><X size={18}/></button><div className="modal-icon"><CalendarCheck size={22}/></div><div className="eyebrow">RESERVE YOUR SPACE</div><h2>تأكيد تفاصيل الحجز</h2><p className="modal-description">راجع تفاصيل موقفك وحدد وقت الوصول والمدة.</p><div className="booking-summary"><div><small>الموقع</small><strong>{location.name}</strong></div><div><small>الموقف المختار</small><strong>{slot.id} · Zone {slot.zone}</strong></div><div><small>سعر الساعة</small><strong>{location.price} جنيه</strong></div></div><div className="booking-fields"><label>تاريخ الوصول<input type="date" value={date} onChange={e => setDate(e.target.value)}/></label><label>وقت الوصول<input type="time" value={time} onChange={e => setTime(e.target.value)}/></label><label className="duration-field">مدة الوقوف<select value={duration} onChange={e => setDuration(e.target.value)}><option value="1">ساعة واحدة</option><option value="2">ساعتان</option><option value="3">3 ساعات</option><option value="4">4 ساعات</option><option value="8">يوم كامل (8 ساعات)</option></select></label></div><div className="booking-total"><span>الإجمالي التقديري</span><strong>{formatNumber(location.price * Number(duration))} <small>جنيه</small></strong></div><p className="demo-disclaimer">هذا حجز تجريبي محفوظ داخل المتصفح، ولا يمثل حجزاً فعلياً لدى الموقع.</p><button className="button button-primary full-button" onClick={() => onConfirm({ date, time, duration: Number(duration), total: location.price * Number(duration) })}>تأكيد الحجز التجريبي <ArrowUpLeft size={16}/></button></div></div>;
}

function BookingsPage({ bookings, onCancel, onExplore }) {
  return <div className="page-content"><PageHeading eyebrow="MY RESERVATIONS" title="حجوزاتي" description="تابع حجوزاتك التجريبية وتفاصيل المواقع والمواقف التي اخترتها." action="احجز موقفاً جديداً" onAction={onExplore}/>
{bookings.length === 0 ? (
  <div className="empty-state bookings-empty">
    <div className="empty-icon"><CalendarDays size={27}/></div>
    <h3>لا توجد حجوزات حتى الآن</h3>
    <p>ابدأ باستكشاف المواقع واختر موقفاً متاحاً لحفظ أول حجز تجريبي لك.</p>
    <button className="button button-primary" onClick={onExplore}>
      استكشف المواقف <ArrowUpLeft size={15}/>
    </button>
  </div>
) : (
  <div className="booking-list">
    {bookings.map(booking => (
      <article className="booking-card" key={booking.id}>
        <div className="booking-date-box">
          <span>{new Date(`${booking.date}T00:00:00`).toLocaleDateString("ar-EG", { day: "2-digit" })}</span>
          <small>{new Date(`${booking.date}T00:00:00`).toLocaleDateString("ar-EG", { month: "short" })}</small>
        </div>

        <div className="booking-main">
          <div className="booking-title-row">
            <div>
              <h3>{booking.locationName}</h3>
              <span>{booking.locationCity} · {booking.slotId}</span>
            </div>

            <span className="booking-status" style={{
              color: booking.status === "cancelled" ? "#ef4444" : "#86efac"
            }}>
              <i/>
              {booking.status === "cancelled"
                ? "ملغي"
                : booking.status === "confirmed"
                  ? "مؤكد"
                  : "تجريبي / محفوظ"}
            </span>
          </div>

          <div className="booking-details">
            <span><CalendarDays size={14}/>{booking.date}</span>
            <span><Clock3 size={14}/>{booking.time}</span>
            <span><CarFront size={14}/>{booking.duration} ساعة</span>
            <span><WalletCards size={14}/>{booking.total} جنيه</span>
          </div>
        </div>

        {booking.status !== "cancelled" && (
          <button className="cancel-booking" onClick={() => onCancel(booking.id)}>
            إلغاء الحجز
          </button>
        )}
      </article>
    ))}
  </div>
)}
  </div>;
}

function ChatPage({ onNavigate }) {
  const [messages, setMessages] = useState([{ role: "assistant", content: "أهلاً بك! أنا مساعد SmartPark الذكي. أقدر أساعدك تستكشف المواقع، تقارن المواقف، وتجهّز حجزاً تجريبياً. تحب نبدأ منين؟" }]);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef(null);
  const conversationId = useRef(`smartpark-${Date.now()}`);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [messages, busy]);
  async function send(text = value) {
    const message = text.trim(); if (!message || busy) return;
    const history = [...messages, { role: "user", content: message }]; setMessages(history); setValue(""); setBusy(true);
    try { const response = await sendChatMessage({ message, conversationId: conversationId.current, history }); setMessages(current => [...current, { role: "assistant", content: response.reply || "لم يصل رد من المساعد.", actions: response.actions || [] }]); }
    catch (error) { setMessages(current => [...current, { role: "assistant", content: `${error.message}. راجع إعداد عنوان الـ Backend.` }]); }
    finally { setBusy(false); }
  }
  return <div className="page-content chat-page"><PageHeading eyebrow="SMARTPARK AI ASSISTANT" title="مساعدك الذكي" description="تحدث مع SmartPark للعثور على موقف مناسب وتجهيز خطوات الحجز."/><div className="assistant-layout"><div className="assistant-intro"><div className="assistant-orb"><Bot size={42}/><span/></div><div className="eyebrow">SMARTER PARKING STARTS HERE</div><h2>قولّي رايح فين،<br/><span>ونلاقي لك موقف.</span></h2><p>المساعد هو نقطة التواصل بينك وبين خدمات SmartPark، ويستخدم OpenAI عبر Backend لتنفيذ البحث وإدارة طلبات الحجز والإلغاء بموافقتك.</p><div className="assistant-capabilities"><div><MapPinned size={16}/><span>البحث عن المواقع</span></div><div><SlidersHorizontal size={16}/><span>مقارنة الخيارات</span></div><div><CalendarCheck size={16}/><span>تجهيز الحجز</span></div></div><div className="agent-status"><span className="status-pulse"/><div><strong>{isBackendConfigured() ? "اتصال Backend مضبوط" : "واجهة المحادثة جاهزة"}</strong><small>{isBackendConfigured() ? "OpenAI Agent · تحقق من حالة الخادم" : "OpenAI Agent · أضف عنوان Backend لتفعيله"}</small></div><span className="demo-pill">{isBackendConfigured() ? "API" : "DEMO"}</span></div></div>
      <div className="chat-window"><div className="chat-window-head"><div className="chat-avatar"><Bot size={20}/><i/></div><div><strong>SmartPark Assistant <span>AI</span></strong><small><i/> متاح للمساعدة</small></div><button className="chat-reset" onClick={() => setMessages([{ role: "assistant", content: "أهلاً بك! أنا مساعد SmartPark الذكي. أقدر أساعدك تستكشف المواقع، تقارن المواقف، وتجهّز حجزاً تجريبياً. تحب نبدأ منين؟" }])}>محادثة جديدة</button></div>
        <div className="chat-messages" ref={listRef}>{messages.map((message, index) => <div className={`chat-message ${message.role}`} key={index}>{message.role === "assistant" && <div className="chat-mini-avatar"><Bot size={14}/></div>}<div className="chat-bubble">{message.role === "assistant" ? (
  <ReactMarkdown>{message.content}</ReactMarkdown>
) : (
  message.content
)}
{message.actions?.length > 0 && <div className="chat-actions">{message.actions.map((action, i) => <button key={i} onClick={() => { if (action.type === "navigate") onNavigate(action.page || (action.label.includes("حجوزاتي") ? "bookings" : action.label.includes("خريطة") ? "map" : "locations")); else send(action.label); }}>{action.label}<ArrowLeft size={13}/></button>)}</div>}</div></div>)}{busy && <div className="chat-message assistant"><div className="chat-mini-avatar"><Bot size={14}/></div><div className="chat-bubble typing"><i/><i/><i/></div></div>}</div>
        <div className="chat-suggestions"><span>جرّب تسألني</span><button onClick={() => send("عايز موقف متاح في مول مصر")}>موقف في مول مصر</button><button onClick={() => send("قارن لي الأسعار بين المولات")}>قارن الأسعار</button><button onClick={() => send("كيف أحجز موقف؟")}>كيف أحجز؟</button></div>
        <form className="chat-composer" onSubmit={e => { e.preventDefault(); send(); }}><input value={value} onChange={e => setValue(e.target.value)} placeholder="اكتب رسالتك للمساعد..." aria-label="اكتب رسالتك"/><button type="submit" disabled={!value.trim() || busy}><Send size={17}/></button></form><div className="chat-privacy"><ShieldCheck size={12}/> بيانات المواقف تجريبية · لا تُدخل بيانات دفع أو معلومات حساسة</div>
      </div></div></div>;
}

function AnalyticsPage() {
  const totalSpaces = locations.reduce((sum, item) => sum + item.spaces, 0);
  const totalAvailable = locations.reduce((sum, item) => sum + item.available, 0);
  const bars = locations.slice(0, 6);
  return <div className="page-content"><PageHeading eyebrow="NETWORK ANALYTICS" title="التحليلات والإحصائيات" description="نظرة تشغيلية على السعة والإشغال وتوزيع المواقع في شبكة SmartPark."/><div className="analytics-notice"><Activity size={16}/> البيانات في هذه الصفحة تجريبية وثابتة للعرض، وسيتم استبدالها بتقارير حية عند ربط قاعدة البيانات.</div><div className="stats-grid analytics-stats"><StatCard icon={ParkingSquareIcon} label="إجمالي السعة" value={formatNumber(totalSpaces)} detail="كل المواقع"/><StatCard icon={CheckCircle2} label="المتاح" value={formatNumber(totalAvailable)} detail="حسب البيانات التجريبية" tone="green"/><StatCard icon={Gauge} label="الإشغال" value={`${Math.round((totalSpaces-totalAvailable)/totalSpaces*100)}%`} detail="متوسط الشبكة" tone="blue"/><StatCard icon={Building2} label="المواقع" value={formatNumber(locations.length)} detail="مواقع ضمن النموذج" tone="purple"/></div><div className="analytics-grid"><div className="wide-panel"><div className="panel-head"><div><div className="eyebrow">OCCUPANCY BY LOCATION</div><h3>نسبة الإشغال حسب الموقع</h3></div><span className="demo-status">DEMO DATA</span></div><div className="bar-chart">{bars.map(item => { const occupied = Math.round(item.occupied/item.spaces*100); return <div className="bar-row" key={item.id}><span>{item.name}</span><div className="bar-track"><i style={{width:`${occupied}%`}}/></div><b>{occupied}%</b></div>; })}</div></div><div className="wide-panel analytics-insight"><div className="insight-icon"><Sparkles size={21}/></div><div className="eyebrow">SMART INSIGHT</div><h3>قراءة أولية للشبكة</h3><p>يعرض هذا النموذج كيفية تقديم ملخص تشغيلي للمدير: مقارنة نسب الإشغال، تحديد المواقع الأعلى ضغطاً، ومتابعة المساحات المتاحة.</p><div className="insight-stat"><span>أعلى سعة ضمن النموذج</span><strong>مطار القاهرة الدولي</strong></div><div className="insight-stat"><span>أعلى نسبة توافر</span><strong>مول العرب</strong></div></div></div></div>;
}

function ProfilePage() { return <div className="page-content"><PageHeading eyebrow="ACCOUNT PROFILE" title="الملف الشخصي" description="إدارة بيانات الحساب وتفضيلات تجربة SmartPark."/><div className="profile-card"><div className="profile-cover"/><div className="profile-details"><div className="profile-avatar">SP</div><div><h2>مستخدم SmartPark</h2><p>حساب تجريبي · عضو منذ ديسمبر 2026</p></div><span className="demo-pill">DEMO ACCOUNT</span></div><div className="profile-info-grid"><div><small>الاسم</small><strong>مستخدم SmartPark</strong></div><div><small>البريد الإلكتروني</small><strong>user@example.com</strong></div><div><small>المدينة</small><strong>القاهرة، مصر</strong></div><div><small>نوع الحساب</small><strong>مستخدم عادي</strong></div></div><div className="profile-note"><ShieldCheck size={16}/> بيانات الحساب هنا تجريبية وليست مرتبطة بتسجيل دخول فعلي.</div></div></div>; }
function SettingsPage() { const [language, setLanguage] = useState("ar"); const [alerts, setAlerts] = useState(true); return <div className="page-content"><PageHeading eyebrow="PREFERENCES" title="الإعدادات" description="تخصيص بعض تفضيلات واجهة SmartPark التجريبية."/><div className="settings-card"><div className="settings-row"><div><strong>لغة الواجهة</strong><small>اختر لغة العرض المفضلة.</small></div><select value={language} onChange={e => setLanguage(e.target.value)}><option value="ar">العربية</option><option value="en">English (واجهة تجريبية)</option></select></div><div className="settings-row"><div><strong>إشعارات الحجز</strong><small>عرض تفضيل الإشعارات في النموذج.</small></div><button className={`toggle ${alerts ? "toggle-on" : ""}`} onClick={() => setAlerts(v => !v)}><i/></button></div><div className="settings-row"><div><strong>حالة التكامل</strong><small>واجهة React جاهزة لعقد API منفصل.</small></div><span className="demo-pill">{isBackendConfigured() ? "API CONFIGURED" : "BACKEND PENDING"}</span></div></div></div>; }

function App() {
  const [page, setPage] = useState(() => window.location.hash.replace("#", "") || "home");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState(locations[0]);
  const [selectedFloor, setSelectedFloor] = useState(locations[0].floors[0]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookings, setBookings] = useState(readBookings);
  const [bookingModal, setBookingModal] = useState(false);
  const pageTitles = { home: "نظرة عامة", locations: "استكشف المواقع", map: "خريطة المواقف", bookings: "حجوزاتي", assistant: "المساعد الذكي", analytics: "التحليلات", profile: "الملف الشخصي", settings: "الإعدادات" };

  useEffect(() => { const sync = () => setPage(window.location.hash.replace("#", "") || "home"); window.addEventListener("hashchange", sync); return () => window.removeEventListener("hashchange", sync); }, []);
  useEffect(() => { localStorage.setItem("smartpark-bookings", JSON.stringify(bookings)); }, [bookings]);
  useEffect(() => {
    let active = true;
    getBookings().then(remoteBookings => {
      if (active && remoteBookings) setBookings(remoteBookings);
    }).catch(error => console.error("تعذر تحميل حجوزات Backend:", error));
    return () => { active = false; };
  }, []);
  useEffect(() => { const handler = event => navigate(event.detail); window.addEventListener("smartpark:navigate", handler); return () => window.removeEventListener("smartpark:navigate", handler); }, []);
  function navigate(next) {
    setPage(next); window.location.hash = next; window.scrollTo({ top: 0, behavior: "smooth" });
    if (next === "bookings" && isBackendConfigured()) {
      getBookings().then(remoteBookings => { if (remoteBookings) setBookings(remoteBookings); })
        .catch(error => console.error("تعذر تحديث الحجوزات:", error));
    }
  }
  function selectLocation(location) { setSelectedLocation(location); setSelectedFloor(location.floors[0]); setSelectedSlot(null); navigate("map"); }
  async function confirmBooking(details) {
    if (!selectedSlot) return;
    const bookingDraft = { locationId: selectedLocation.id, locationName: selectedLocation.name, locationCity: selectedLocation.city, slotId: selectedSlot.id, floor: selectedFloor, zone: selectedSlot.zone, ...details, createdAt: new Date().toISOString() };
    try {
      const remoteBooking = await createRemoteBooking(bookingDraft);
      const booking = remoteBooking || { id: `SP-${Date.now().toString().slice(-7)}`, ...bookingDraft };
      setBookings(current => [booking, ...current.filter(item => item.id !== booking.id)]);
      setBookingModal(false); setSelectedSlot(null); navigate("bookings");
    } catch (error) {
      window.alert(error.message || "تعذر حفظ الحجز. حاول مرة أخرى.");
    }
  }
  async function cancelBooking(id) {
    if (!window.confirm("هل أنت متأكد من إلغاء هذا الحجز؟")) return;
    try {
      await cancelRemoteBooking(id);
      setBookings(current => current.filter(item => item.id !== id));
    } catch (error) {
      window.alert(error.message || "تعذر إلغاء الحجز. حاول مرة أخرى.");
    }
  }
  return <div className="app-root" dir="rtl"><Sidebar page={page} onNavigate={navigate} bookingsCount={bookings.length} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen}/><main className="main-shell"><Topbar title={pageTitles[page] || "SmartPark"} onMenu={() => setMobileOpen(true)} onNavigate={navigate} query={globalQuery} setQuery={setGlobalQuery}/>
    {page === "home" && <HomePage onNavigate={navigate} onSelectLocation={selectLocation} bookingsCount={bookings.length}/>}
    {page === "locations" && <LocationsPage onSelectLocation={selectLocation} globalQuery={globalQuery}/>}
    {page === "map" && <ParkingMap selectedLocation={selectedLocation} setSelectedLocation={setSelectedLocation} selectedFloor={selectedFloor} setSelectedFloor={setSelectedFloor} selectedSlot={selectedSlot} setSelectedSlot={setSelectedSlot} onBook={() => setBookingModal(true)}/>}
    {page === "bookings" && <BookingsPage bookings={bookings} onCancel={cancelBooking} onExplore={() => navigate("locations")}/>}
    {page === "assistant" && <ChatPage onNavigate={navigate}/> }
    {page === "analytics" && <AnalyticsPage/>}
    {page === "profile" && <ProfilePage/>}
    {page === "settings" && <SettingsPage/>}
    <footer className="app-footer"><Brand/><span>© 2026 SmartPark AI · واجهة تجريبية قابلة للتطوير</span><span className="footer-links">Privacy <i/> Terms <i/> Support</span></footer>
  </main>{bookingModal && selectedSlot && <BookingModal location={selectedLocation} slot={selectedSlot} onClose={() => setBookingModal(false)} onConfirm={confirmBooking}/>}</div>;
}

export default App;
