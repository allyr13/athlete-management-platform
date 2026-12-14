export default function RosterLoading() {
  return (

    <main
      aria-busy="true"
      aria-label="Loading roster"
      className="mx-auto w-full max-w-400 space-y-6 p-4 sm:p-6 lg:p-8"
    >

      <div className="animate-pulse space-y-6">

        {/* PAGE HEADER */}

        <div className="flex items-start justify-between gap-4">

          <div className="space-y-3">

            <div className="h-8 w-32 rounded-lg bg-border" />

            <div className="h-4 w-64 max-w-full rounded bg-border" />

          </div>

          <div className="h-10 w-32 rounded-lg bg-border" />

        </div>

        {/* SUMMARY CARDS */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {Array.from(
            { length: 4 },
            (_, index) => (

              <div
                key={`stat-${index}`}
                className="space-y-4 rounded-2xl border border-border bg-surface p-5"
              >

                <div className="h-4 w-28 rounded bg-border" />

                <div className="h-8 w-12 rounded bg-border" />

                <div className="h-3 w-full rounded bg-border" />

              </div>

            )
          )}

        </div>

        {/* TABLE SKELETON */}

        <div className="overflow-hidden rounded-2xl border border-border bg-surface">

          <div className="space-y-3 border-b border-border p-5">

            <div className="h-5 w-32 rounded bg-border" />

            <div className="h-3 w-56 max-w-full rounded bg-border" />

          </div>

          {Array.from(
            { length: 5 },
            (_, index) => (

              <div
                key={`row-${index}`}
                className="flex items-center gap-4 border-b border-border p-5"
              >

                <div className="h-11 w-11 shrink-0 rounded-full bg-border" />

                <div className="flex-1 space-y-2">

                  <div className="h-4 w-32 max-w-full rounded bg-border" />

                  <div className="h-3 w-40 max-w-full rounded bg-border" />

                </div>

                <div className="hidden h-6 w-12 rounded bg-border sm:block" />

                <div className="hidden h-6 w-20 rounded bg-border md:block" />

                <div className="h-6 w-16 rounded-full bg-border" />

              </div>

            )
          )}

        </div>

      </div>

    </main>

  );
}