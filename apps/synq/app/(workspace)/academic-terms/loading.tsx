export default function AcademicTermsLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading academic terms"
      className="
        mx-auto w-full max-w-400
        space-y-6 px-4 py-6
        sm:px-6 lg:px-8 lg:py-8
      "
    >
      <div className="animate-pulse space-y-6">

        {/* PAGE HEADER */}

        <div
          className="
            flex flex-col gap-3
            sm:flex-row sm:items-center
            sm:justify-between
          "
        >
          <div className="space-y-2">
            <div
              className="
                h-8 w-48 rounded-md
                bg-muted/15
              "
            />

            <div
              className="
                h-4 w-64 max-w-full
                rounded-md bg-muted/10
              "
            />
          </div>

          <div
            className="
              h-10 w-40 rounded-lg
              bg-muted/15
            "
          />
        </div>


        {/* ORGANIZATION CONTEXT */}

        <div
          className="
            h-4 w-72 max-w-full
            rounded-md bg-muted/10
          "
        />


        {/* WORKING TERM CARD */}

        <div
          className="
            rounded-xl border border-border
            bg-surface
          "
        >
          <div
            className="
              flex items-center
              justify-between gap-3
              border-b border-border p-5
            "
          >
            <div className="flex items-center gap-3">
              <div
                className="
                  h-11 w-11 rounded-xl
                  bg-muted/15
                "
              />

              <div className="space-y-2">
                <div
                  className="
                    h-4 w-40 rounded
                    bg-muted/15
                  "
                />

                <div
                  className="
                    h-3 w-24 rounded
                    bg-muted/10
                  "
                />
              </div>
            </div>

            <div
              className="
                hidden h-10 w-28 rounded-lg
                bg-muted/15 sm:block
              "
            />
          </div>

          <div className="space-y-3 p-5">
            <div
              className="
                h-6 w-44 rounded
                bg-muted/15
              "
            />

            <div
              className="
                h-4 w-52 max-w-full
                rounded bg-muted/10
              "
            />

            <div
              className="
                h-3 w-full rounded
                bg-muted/10
              "
            />
          </div>
        </div>


        {/* ORGANIZATION SECTION HEADER */}

        <div className="space-y-2">
          <div
            className="
              h-6 w-56 rounded
              bg-muted/15
            "
          />

          <div
            className="
              h-4 w-72 max-w-full
              rounded bg-muted/10
            "
          />
        </div>


        {/* OVERVIEW CARDS */}

        <div
          className="
            grid grid-cols-2 gap-3
            sm:grid-cols-3 xl:grid-cols-5
          "
        >
          {Array.from({ length: 5 }).map(
            (_, index) => (
              <div
                key={index}
                className="
                  space-y-3 rounded-xl
                  border border-border
                  bg-surface p-4
                "
              >
                <div
                  className="
                    h-3 w-20 rounded
                    bg-muted/10
                  "
                />

                <div
                  className="
                    h-7 w-12 rounded
                    bg-muted/15
                  "
                />
              </div>
            )
          )}
        </div>


        {/* TABLE */}

        <div
          className="
            overflow-hidden rounded-xl
            border border-border bg-surface
          "
        >
          <div
            className="
              grid grid-cols-1 gap-3
              border-b border-border p-4
              sm:grid-cols-4
            "
          >
            {Array.from({ length: 4 }).map(
              (_, index) => (
                <div
                  key={index}
                  className="
                    h-10 rounded-lg
                    bg-muted/10
                  "
                />
              )
            )}
          </div>

          {Array.from({ length: 5 }).map(
            (_, index) => (
              <div
                key={index}
                className="
                  flex items-center gap-4
                  border-b border-border p-4
                  last:border-b-0
                "
              >
                <div
                  className="
                    h-10 w-10 shrink-0
                    rounded-lg bg-muted/15
                  "
                />

                <div className="flex-1 space-y-2">
                  <div
                    className="
                      h-4 w-32 rounded
                      bg-muted/15
                    "
                  />

                  <div
                    className="
                      h-3 w-24 rounded
                      bg-muted/10
                    "
                  />
                </div>

                <div
                  className="
                    hidden h-5 w-20 rounded
                    bg-muted/10 sm:block
                  "
                />
              </div>
            )
          )}
        </div>

      </div>
    </main>
  );
}