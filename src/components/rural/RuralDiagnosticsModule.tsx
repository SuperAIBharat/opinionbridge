import React, { useState, useMemo } from 'react';
import {
  Search,
  MapPin,
  Clock,
  Accessibility,
  Home,
  Languages,
  CheckCircle2,
  X,
  Printer,
  Building2,
  AlertCircle,
  ArrowRight,
  CheckSquare,
  Square,
  Users,
  Lock,
} from 'lucide-react';
import {
  SyntheticProvider,
  SYNTHETIC_PROVIDERS,
  DiagnosticServiceType,
  DiagnosticServiceRequest,
  RequestStatus,
  calculateStraightLineDistanceMiles,
  renderReportedAttribute,
  CAREGIVER_COORDINATION_CHECKLIST,
} from '../../data/ruralDiagnosticsData';

interface RuralDiagnosticsModuleProps {
  onBackToMain?: () => void;
}

export const RuralDiagnosticsModule: React.FC<RuralDiagnosticsModuleProps> = () => {
  // Navigation: Patient Search vs. Caregiver Checklist vs. Provider Workspace vs. My Requests
  const [activeTab, setActiveTab] = useState<'patient' | 'checklist' | 'provider' | 'my_requests'>('patient');

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedService, setSelectedService] = useState<string>('all');
  const [filterWheelchair, setFilterWheelchair] = useState(false);
  const [filterHomeSample, setFilterHomeSample] = useState(false);
  const [filterPrivateFacilities, setFilterPrivateFacilities] = useState(false);
  const [filterFemaleStaff, setFilterFemaleStaff] = useState(false);
  const [filterLanguage, setFilterLanguage] = useState<string>('all');

  // Checklist state
  const [completedChecklistIds, setCompletedChecklistIds] = useState<Set<string>>(
    new Set(['chk-order'])
  );

  // Location permission state
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Requests state (in-memory demo store initialized with a sample request)
  const [requests, setRequests] = useState<DiagnosticServiceRequest[]>([
    {
      id: 'req-demo-01',
      patientId: 'demo-user-1',
      patientSyntheticName: 'Arthur Pendelton [DEMO]',
      providerId: 'prov-demo-02',
      providerName: 'Pine Ridge Regional Diagnostic Imaging [DEMO]',
      serviceRequested: 'Coronary CT Angiography (CCTA)',
      referringClinicianName: 'Dr. Marcus Reed, MD (Cardiology Second Opinion)',
      prescriptionDate: '2026-11-04',
      status: 'submitted',
      preferredDate: '2026-11-25',
      createdAt: Date.now() - 86400000 * 2,
      updatedAt: Date.now() - 86400000 * 2,
    },
  ]);

  // Request Modal State
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [selectedProviderForRequest, setSelectedProviderForRequest] = useState<SyntheticProvider | null>(null);
  const [requestedServiceType, setRequestedServiceType] = useState<DiagnosticServiceType>('Transthoracic Echocardiogram (TTE)');
  const [referringDoctorInput, setReferringDoctorInput] = useState('Dr. Eleanor Vance, MD');
  const [preferredDateInput, setPreferredDateInput] = useState('');
  const [requestSubmittedSuccess, setRequestSubmittedSuccess] = useState(false);

  // Printable summary state
  const [printableRequest, setPrintableRequest] = useState<DiagnosticServiceRequest | null>(null);

  // Toggle checklist item
  const toggleChecklistItem = (id: string) => {
    setCompletedChecklistIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Explicit location permission request
  const handleRequestLocation = () => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        setLocationError(`Location access declined or unavailable: ${err.message}`);
      }
    );
  };

  // Filtered providers
  const filteredProviders = useMemo(() => {
    return SYNTHETIC_PROVIDERS.filter((p) => {
      // Query filter (town, postalCode, name)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesQuery =
          p.town.toLowerCase().includes(q) ||
          p.postalCode.includes(q) ||
          p.name.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      // Service filter
      if (selectedService !== 'all') {
        const hasService = p.servicesOffered.some((s) => s.service === selectedService);
        if (!hasService) return false;
      }

      // Accessibility filter
      if (filterWheelchair && !p.wheelchairAccessible) return false;

      // Home sample collection filter
      if (filterHomeSample && !p.homeSampleCollection) return false;

      // Private facilities filter
      if (filterPrivateFacilities && p.privateFacilitiesReported !== true) return false;

      // Female staff reported filter
      if (filterFemaleStaff && p.femaleStaffReported !== true) return false;

      // Language filter
      if (filterLanguage !== 'all' && !p.languagesSupported.includes(filterLanguage)) {
        return false;
      }

      return true;
    });
  }, [
    searchQuery,
    selectedService,
    filterWheelchair,
    filterHomeSample,
    filterPrivateFacilities,
    filterFemaleStaff,
    filterLanguage,
  ]);

  // Submit patient request
  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProviderForRequest) return;

    const newReq: DiagnosticServiceRequest = {
      id: `req-${Date.now()}`,
      patientId: 'demo-user-1',
      patientSyntheticName: 'Demo Patient #402',
      providerId: selectedProviderForRequest.id,
      providerName: selectedProviderForRequest.name,
      serviceRequested: requestedServiceType,
      referringClinicianName: referringDoctorInput || 'Clinician on Referral Slip',
      prescriptionDate: new Date().toISOString().split('T')[0],
      status: 'submitted',
      preferredDate: preferredDateInput || 'Flexible within 2 weeks',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    setRequests((prev) => [newReq, ...prev]);
    setRequestSubmittedSuccess(true);
    setTimeout(() => {
      setIsRequestModalOpen(false);
      setRequestSubmittedSuccess(false);
      setActiveTab('my_requests');
    }, 1200);
  };

  // Patient cancel request
  const handleCancelRequest = (reqId: string) => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: 'cancelled',
              cancellationReason: 'Cancelled by patient',
              updatedAt: Date.now(),
            }
          : r
      )
    );
  };

  // Provider actions
  const handleProviderAccept = (reqId: string) => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: 'awaiting_provider',
              providerNotes: 'Accepted for review. Proposing time slot.',
              updatedAt: Date.now(),
            }
          : r
      )
    );
  };

  const handleProviderSchedule = (reqId: string, timeSlot: string) => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: 'scheduled',
              confirmedTimeSlot: timeSlot,
              updatedAt: Date.now(),
            }
          : r
      )
    );
  };

  const handleProviderDecline = (reqId: string, reason: string) => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: 'declined',
              cancellationReason: reason,
              updatedAt: Date.now(),
            }
          : r
      )
    );
  };

  const handleProviderComplete = (reqId: string) => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: 'completed',
              operationalCompletedAt: Date.now(),
              updatedAt: Date.now(),
            }
          : r
      )
    );
  };

  const getStatusBadge = (status: RequestStatus) => {
    switch (status) {
      case 'submitted':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-100 text-blue-800">Simulated request — not a real booking (Submitted)</span>;
      case 'awaiting_provider':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800">Simulated request — not a real booking (Awaiting Provider)</span>;
      case 'scheduled':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-teal-100 text-teal-800">Simulated request — not a real booking (Scheduled Demo)</span>;
      case 'completed':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-200 text-slate-800">Operationally Completed</span>;
      case 'cancelled':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-100 text-rose-800">Cancelled</span>;
      case 'declined':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-100 text-rose-800">Declined by Provider</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700">Draft</span>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Module Title & Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">
              Rural Diagnostics Coordination
            </h2>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-100 text-indigo-800">
              Service Discovery [DEMO]
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Coordinate access to diagnostic services for tests already requested by your clinician.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <div className="bg-slate-100 p-1 rounded-lg border border-slate-200 flex flex-wrap text-xs">
            <button
              onClick={() => setActiveTab('patient')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                activeTab === 'patient'
                  ? 'bg-white shadow-xs text-indigo-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Find Facilities
            </button>
            <button
              onClick={() => setActiveTab('checklist')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                activeTab === 'checklist'
                  ? 'bg-white shadow-xs text-teal-800 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Caregiver Checklist ({completedChecklistIds.size}/{CAREGIVER_COORDINATION_CHECKLIST.length})
            </button>
            <button
              onClick={() => setActiveTab('my_requests')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                activeTab === 'my_requests'
                  ? 'bg-white shadow-xs text-indigo-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              My Requests ({requests.length})
            </button>
            <button
              onClick={() => setActiveTab('provider')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                activeTab === 'provider'
                  ? 'bg-white shadow-xs text-teal-800 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Provider Portal [DEMO]
            </button>
          </div>
        </div>
      </div>

      {/* Strict Clinical Boundary Notice */}
      <div className="bg-amber-50/80 border border-amber-300 rounded-xl p-4 text-xs text-amber-950 flex items-start space-x-3">
        <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-amber-900">
            Clinical Scope & Operational Policy
          </p>
          <p className="leading-relaxed">
            This module coordinates logistical access to diagnostic providers for clinical evaluations <strong>already ordered by a qualified medical professional</strong>. It does not recommend new tests, assess clinical necessity, or imply that a provider is clinically suitable merely because it is located nearby. Facility details and prices are verified synthetic demo listings.
          </p>
        </div>
      </div>

      {/* TAB 1: PATIENT SEARCH & DISCOVERY */}
      {activeTab === 'patient' && (
        <div className="space-y-6">
          {/* Search & Filter Bar */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Town / Postal Code Search */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter town, postal code, or facility name..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              {/* Service Filter */}
              <div>
                <select
                  value={selectedService}
                  onChange={(e) => setSelectedService(e.target.value)}
                  className="w-full py-2 px-3 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500 bg-white"
                >
                  <option value="all">All Ordered Diagnostic Services</option>
                  <option value="Exercise Treadmill Stress Echocardiogram">Exercise Treadmill Stress Echo</option>
                  <option value="Coronary CT Angiography (CCTA)">Coronary CT Angiography (CCTA)</option>
                  <option value="Transthoracic Echocardiogram (TTE)">Transthoracic Echo (TTE)</option>
                  <option value="Holter Monitor (24h/48h)">Holter Monitor (24h/48h)</option>
                  <option value="Comprehensive Metabolic Panel (CMP)">Comprehensive Metabolic Panel</option>
                  <option value="Lipid Panel">Lipid Panel</option>
                  <option value="Chest X-Ray (1-2 views)">Chest X-Ray</option>
                </select>
              </div>

              {/* Location Permission Control */}
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleRequestLocation}
                  className="w-full inline-flex items-center justify-center space-x-1.5 py-2 px-3 rounded-lg text-xs font-medium border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{userLocation ? 'Location Active (Straight-Line)' : 'Estimate Straight-Line Distance'}</span>
                </button>
              </div>
            </div>

            {/* Checkbox filters */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">Deterministic Filters:</span>
              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterWheelchair}
                  onChange={(e) => setFilterWheelchair(e.target.checked)}
                  className="rounded text-indigo-600"
                />
                <span>Wheelchair Accessible</span>
              </label>

              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterHomeSample}
                  onChange={(e) => setFilterHomeSample(e.target.checked)}
                  className="rounded text-indigo-600"
                />
                <span>Home Sample Collection</span>
              </label>

              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterPrivateFacilities}
                  onChange={(e) => setFilterPrivateFacilities(e.target.checked)}
                  className="rounded text-indigo-600"
                />
                <span>Private Facilities Reported</span>
              </label>

              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterFemaleStaff}
                  onChange={(e) => setFilterFemaleStaff(e.target.checked)}
                  className="rounded text-indigo-600"
                />
                <span>Female Staff Availability Reported</span>
              </label>

              <div className="flex items-center space-x-1.5">
                <Languages className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={filterLanguage}
                  onChange={(e) => setFilterLanguage(e.target.value)}
                  className="text-xs border border-slate-200 rounded px-2 py-0.5 bg-white"
                >
                  <option value="all">Any Language</option>
                  <option value="Spanish">Spanish Support</option>
                  <option value="Tagalog">Tagalog Support</option>
                </select>
              </div>
            </div>

            {locationError && (
              <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded border border-amber-200">
                {locationError}
              </p>
            )}
            {userLocation && (
              <p className="text-[11px] text-teal-700 bg-teal-50 p-2 rounded border border-teal-200 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Showing straight-line distance estimates. Actual road travel distance may vary.</span>
              </p>
            )}
          </div>

          {/* Low-bandwidth List View of Providers */}
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Found {filteredProviders.length} synthetic diagnostic provider(s)</span>
              <span>Low-Bandwidth Directory Mode</span>
            </div>

            {filteredProviders.length === 0 ? (
              <div className="bg-white p-8 rounded-xl border border-dashed border-slate-300 text-center text-slate-500 text-xs">
                No diagnostic facilities matched your search and filter criteria. Try adjusting your filters or expanding your postal area search.
              </div>
            ) : (
              filteredProviders.map((provider) => {
                const distanceMiles = userLocation
                  ? calculateStraightLineDistanceMiles(
                      userLocation.lat,
                      userLocation.lng,
                      provider.coordinates.lat,
                      provider.coordinates.lng
                    )
                  : null;

                return (
                  <div
                    key={provider.id}
                    className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4 hover:border-indigo-300 transition-colors"
                  >
                    {/* Facility Header */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {provider.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Synthetic Provider Fixture
                          </span>
                        </div>
                        <div className="flex items-center space-x-3 text-xs text-slate-500 mt-1">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {provider.town}, Postal Code {provider.postalCode} ({provider.region})
                          </span>
                          {distanceMiles !== null && (
                            <span className="font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                              ~{distanceMiles} miles (straight-line estimate)
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProviderForRequest(provider);
                          setRequestedServiceType(provider.servicesOffered[0].service);
                          setIsRequestModalOpen(true);
                        }}
                        className="inline-flex items-center justify-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shrink-0 shadow-xs cursor-pointer"
                      >
                        <span>Request Coordination</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Facility Attributes with Explicit "Not reported" Rule */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{provider.operatingHours || 'Not reported'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Accessibility className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Wheelchair: {renderReportedAttribute(provider.wheelchairAccessible)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Home className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Home Collection: {renderReportedAttribute(provider.homeSampleCollection)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Private Facilities: {renderReportedAttribute(provider.privateFacilitiesReported)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Female Staff: {renderReportedAttribute(provider.femaleStaffReported)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Languages className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Languages: {provider.languagesSupported.length > 0 ? provider.languagesSupported.join(', ') : 'Not reported'}
                        </span>
                      </div>
                    </div>

                    {/* Offered Diagnostic Services & Pricing Disclosures */}
                    <div className="space-y-2 pt-2">
                      <h4 className="text-xs font-semibold text-slate-800">
                        Available Clinician-Requested Services:
                      </h4>
                      <div className="space-y-2">
                        {provider.servicesOffered.map((s, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-slate-900">{s.service}</span>
                              <span className="font-mono font-bold text-slate-800">
                                {s.priceCurrency} ${s.estimatedCost}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-600 grid grid-cols-1 sm:grid-cols-2 gap-1">
                              <div><span className="font-medium text-slate-700">Inclusions:</span> {s.inclusions}</div>
                              <div><span className="font-medium text-slate-700">Exclusions:</span> {s.exclusions}</div>
                            </div>
                            <div className="text-[10px] text-indigo-900 bg-indigo-50/70 p-1.5 rounded border border-indigo-100 italic">
                              {s.verifiedInstructions}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Price Freshness: Verified on {new Date(s.priceFreshnessTimestamp).toLocaleDateString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Card Footer: Source, Verification Status, Last Updated */}
                    <div className="pt-2 text-[10px] text-slate-400 flex flex-wrap justify-between gap-2 border-t border-slate-100">
                      <span>Source: <strong>{provider.source}</strong></span>
                      <span>Verification Status: <strong>{provider.verificationStatus === 'verified_demo_facility' ? 'Verified Demo Facility' : 'Community Partner Demo'}</strong></span>
                      <span>Last Updated: <strong>{new Date(provider.lastUpdatedTimestamp).toLocaleDateString()}</strong></span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CAREGIVER COORDINATION CHECKLIST */}
      {activeTab === 'checklist' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Caregiver Diagnostic Coordination Checklist
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Actionable planning steps for caregivers and patients before attending diagnostic appointments.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                {completedChecklistIds.size} of {CAREGIVER_COORDINATION_CHECKLIST.length} Completed
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {CAREGIVER_COORDINATION_CHECKLIST.map((item) => {
                const isDone = completedChecklistIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleChecklistItem(item.id)}
                    className="py-3 flex items-start space-x-3 cursor-pointer hover:bg-slate-50/60 p-2 rounded-lg transition-colors"
                  >
                    <div className="mt-0.5 text-teal-600">
                      {isDone ? (
                        <CheckSquare className="w-5 h-5 text-teal-600" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="flex-1 text-xs">
                      <p className={`font-semibold ${isDone ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                        {item.task}
                      </p>
                      <p className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {item.category}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MY REQUESTS & STATUS */}
      {activeTab === 'my_requests' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Your Diagnostic Coordination Requests ({requests.length})
            </h3>
            <span className="text-xs text-slate-500">
              Simulated coordination request — not a real clinic booking
            </span>
          </div>

          {requests.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-dashed border-slate-300 text-center text-slate-500 text-xs">
              You have no active coordination requests. Search for a facility in the "Find Facilities" tab to request coordination.
            </div>
          ) : (
            requests.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-bold text-slate-900 text-sm">{r.serviceRequested}</h4>
                      {getStatusBadge(r.status)}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Facility: <strong>{r.providerName}</strong>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Ordering Clinician: {r.referringClinicianName} • Requested: {new Date(r.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setPrintableRequest(r)}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 text-xs cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Summary</span>
                    </button>
                    {r.status !== 'cancelled' && r.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => handleCancelRequest(r.id)}
                        className="px-3 py-1.5 rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-medium cursor-pointer"
                      >
                        Cancel Request
                      </button>
                    )}
                  </div>
                </div>

                {r.confirmedTimeSlot && (
                  <div className="p-2.5 rounded bg-teal-50 border border-teal-200 text-teal-900 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>
                      <strong>Simulated Confirmed Appointment:</strong> {r.confirmedTimeSlot}
                    </span>
                  </div>
                )}

                {r.cancellationReason && (
                  <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                    Status Note: {r.cancellationReason}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: PROVIDER WORKSPACE (DEMO ROLE) */}
      {activeTab === 'provider' && (
        <div className="space-y-4">
          <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Building2 className="w-6 h-6 text-teal-400" />
              <div>
                <h3 className="font-bold text-sm">Provider Operational Portal [DEMO]</h3>
                <p className="text-xs text-slate-400">
                  Manage incoming coordination requests and update verified scheduling availability.
                </p>
              </div>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800 text-teal-300 font-mono">
              Provider Mode: Active
            </span>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Pending Incoming Patient Requests ({requests.filter((r) => r.status === 'submitted' || r.status === 'awaiting_provider').length})
            </h4>

            {requests.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 text-xs">{r.patientSyntheticName}</span>
                    <p className="text-xs text-slate-600">
                      Service: <strong>{r.serviceRequested}</strong>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Doctor: {r.referringClinicianName} • Preferred Date: {r.preferredDate}
                    </p>
                  </div>
                  <div>{getStatusBadge(r.status)}</div>
                </div>

                {r.status === 'submitted' && (
                  <div className="flex items-center space-x-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleProviderAccept(r.id)}
                      className="px-3 py-1.5 rounded bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 cursor-pointer"
                    >
                      Accept for Scheduling
                    </button>
                    <button
                      type="button"
                      onClick={() => handleProviderDecline(r.id, 'Capacity full for this testing week')}
                      className="px-3 py-1.5 rounded bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                )}

                {r.status === 'awaiting_provider' && (
                  <div className="flex items-center space-x-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleProviderSchedule(r.id, 'Thursday, Nov 26 @ 10:30 AM')}
                      className="px-3 py-1.5 rounded bg-teal-600 text-white text-xs font-medium hover:bg-teal-700 cursor-pointer"
                    >
                      Confirm Slot: Nov 26 @ 10:30 AM
                    </button>
                    <button
                      type="button"
                      onClick={() => handleProviderSchedule(r.id, 'Friday, Nov 27 @ 2:00 PM')}
                      className="px-3 py-1.5 rounded bg-teal-600 text-white text-xs font-medium hover:bg-teal-700 cursor-pointer"
                    >
                      Confirm Slot: Nov 27 @ 2:00 PM
                    </button>
                  </div>
                )}

                {r.status === 'scheduled' && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-teal-700 font-medium">Scheduled for: {r.confirmedTimeSlot}</span>
                    <button
                      type="button"
                      onClick={() => handleProviderComplete(r.id)}
                      className="px-3 py-1 rounded bg-slate-800 text-white text-[11px] cursor-pointer"
                    >
                      Mark Operationally Completed
                    </button>
                  </div>
                )}

                {r.status === 'completed' && (
                  <p className="text-[11px] text-slate-500 italic">
                    Testing acquisition completed. (Operational log only; does not imply medical normality of findings).
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REQUEST COORDINATION MODAL */}
      {isRequestModalOpen && selectedProviderForRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Submit Diagnostic Coordination Request
              </h3>
              <button
                onClick={() => setIsRequestModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRequest} className="p-6 space-y-4 text-xs">
              <div className="bg-indigo-50 border border-indigo-200 p-3 rounded-lg text-indigo-900">
                <strong>Facility:</strong> {selectedProviderForRequest.name} ({selectedProviderForRequest.town})
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Ordered Diagnostic Service:
                </label>
                <select
                  value={requestedServiceType}
                  onChange={(e) => setRequestedServiceType(e.target.value as DiagnosticServiceType)}
                  className="w-full p-2 border border-slate-300 rounded-md bg-white text-xs"
                >
                  {selectedProviderForRequest.servicesOffered.map((s, i) => (
                    <option key={i} value={s.service}>
                      {s.service} (${s.estimatedCost} {s.priceCurrency})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Ordering Clinician Name (from Referral / Order Slip):
                </label>
                <input
                  type="text"
                  required
                  value={referringDoctorInput}
                  onChange={(e) => setReferringDoctorInput(e.target.value)}
                  placeholder="e.g. Dr. Eleanor Vance, MD"
                  className="w-full p-2 border border-slate-300 rounded-md text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Preferred Date or Timeline:
                </label>
                <input
                  type="text"
                  value={preferredDateInput}
                  onChange={(e) => setPreferredDateInput(e.target.value)}
                  placeholder="e.g. Next Tuesday morning or within 10 days"
                  className="w-full p-2 border border-slate-300 rounded-md text-xs"
                />
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-600 text-[11px] leading-relaxed">
                * Simulated request — not a real booking. By submitting, your coordination request will be routed to the facility demonstration queue.
              </div>

              {requestSubmittedSuccess && (
                <div className="p-2.5 rounded bg-teal-100 text-teal-800 text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-teal-600" />
                  <span>Coordination request submitted successfully!</span>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRequestModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-indigo-600 text-white font-medium hover:bg-indigo-700 cursor-pointer"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE REQUEST SUMMARY MODAL */}
      {printableRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="font-bold text-slate-900 text-base">
                Diagnostic Request Summary
              </h3>
              <button
                type="button"
                onClick={() => setPrintableRequest(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <p><strong>Request ID:</strong> {printableRequest.id}</p>
              <p><strong>Facility:</strong> {printableRequest.providerName}</p>
              <p><strong>Diagnostic Service:</strong> {printableRequest.serviceRequested}</p>
              <p><strong>Ordering Clinician:</strong> {printableRequest.referringClinicianName}</p>
              <p><strong>Preferred Date:</strong> {printableRequest.preferredDate}</p>
              <p><strong>Status:</strong> Simulated request — not a real booking</p>
              {printableRequest.confirmedTimeSlot && (
                <p><strong>Scheduled Slot:</strong> {printableRequest.confirmedTimeSlot}</p>
              )}
            </div>

            <div className="p-3 bg-amber-50 rounded border border-amber-200 text-[11px] text-amber-900">
              Note: This is a synthetic coordination summary for healthcare scheduling coordination only.
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 cursor-pointer"
              >
                Print
              </button>
              <button
                type="button"
                onClick={() => setPrintableRequest(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
