export default function AvailabilityLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading team availability"
      className="min-w-0 animate-pulse space-y-6"
    >

      {/* PAGE HEADER */}

      <div className="flex items-start gap-4">

        <div className="h-12 w-12 rounded-xl bg-border" />

        <div className="flex-1 space-y-3">

          <div className="h-3 w-28 rounded bg-border" />

          <div className="h-8 w-48 rounded bg-border" />

          <div className="h-4 w-full max-w-xl rounded bg-border" />

        </div>

      </div>


      {/* ACADEMIC TERM */}

      <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4">

        <div className="h-10 w-10 rounded-lg bg-border" />

        <div className="space-y-2">

          <div className="h-3 w-32 rounded bg-border" />

          <div className="h-4 w-48 rounded bg-border" />

        </div>

      </div>


      {/* OVERVIEW */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        {Array.from({ length: 4 }).map(
          (_, index) => (

            <div
              key={index}
              className="space-y-3 rounded-xl border border-border bg-surface p-4"
            >

              <div className="h-3 w-24 rounded bg-border" />

              <div className="h-8 w-16 rounded bg-border" />

              <div className="h-3 w-full rounded bg-border" />

            </div>

          )
        )}

      </div>


      {/* COVERAGE */}

      <div className="space-y-4 rounded-xl border border-border bg-surface p-4">

        <div className="h-4 w-48 rounded bg-border" />

        <div className="h-3 w-full rounded-full bg-border" />

        <div className="h-3 w-32 rounded bg-border" />

      </div>


      {/* INFORMATION */}

      <div className="space-y-3 rounded-xl border border-border bg-surface p-4">

        <div className="h-4 w-48 rounded bg-border" />

        <div className="h-3 w-full rounded bg-border" />

        <div className="h-3 w-3/4 rounded bg-border" />

      </div>


      {/* VIEW TABS */}

      <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface p-2">

        <div className="h-11 rounded-lg bg-border" />

        <div className="h-11 rounded-lg bg-border" />

      </div>


      {/* HEATMAP HEADER */}

      <div className="space-y-4 rounded-xl border border-border bg-surface p-4">

        <div className="h-5 w-48 rounded bg-border" />

        <div className="h-4 w-64 max-w-full rounded bg-border" />

        <div className="h-12 w-full rounded-lg bg-border" />

      </div>


      {/* HEATMAP */}

      <div className="overflow-hidden rounded-xl border border-border bg-surface p-4">

        <div className="grid grid-cols-8 gap-2">

          {Array.from({ length: 88 }).map(
            (_, index) => (

              <div
                key={index}
                className="h-9 rounded bg-border"
              />

            )
          )}

        </div>

      </div>

      <span className="sr-only">
        Loading availability records and scheduling commitments.
      </span>

    </main>
  );
}