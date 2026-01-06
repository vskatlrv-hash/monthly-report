export default function DashboardLoading() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
            {/* Header Skeleton */}
            <header className="bg-white border-b border-slate-200 shadow-sm">
                <div className="max-w-7xl mx-auto px-6 py-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
                            <div className="h-4 w-48 bg-slate-100 rounded animate-pulse mt-2" />
                        </div>
                        <div className="h-10 w-10 rounded-full bg-slate-200 animate-pulse" />
                    </div>
                </div>
            </header>

            {/* Main Content Skeleton */}
            <main className="max-w-7xl mx-auto px-6 py-8">
                {/* KPI Cards Skeleton */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="bg-white rounded-xl border-2 border-slate-200 p-6 shadow-sm">
                            <div className="h-4 w-24 bg-slate-200 rounded animate-pulse" />
                            <div className="h-8 w-32 bg-slate-200 rounded animate-pulse mt-2" />
                            <div className="h-3 w-20 bg-slate-100 rounded animate-pulse mt-2" />
                        </div>
                    ))}
                </div>

                {/* View Toggle Skeleton */}
                <div className="flex items-center justify-between mb-6">
                    <div className="h-10 w-48 bg-slate-200 rounded-lg animate-pulse" />
                    <div className="h-10 w-40 bg-slate-200 rounded-lg animate-pulse" />
                </div>

                {/* Table Skeleton */}
                <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
                    <div className="p-4">
                        <div className="space-y-3">
                            {[...Array(8)].map((_, i) => (
                                <div key={i} className="flex items-center gap-4">
                                    <div className="h-10 flex-1 bg-slate-100 rounded animate-pulse" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
