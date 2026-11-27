import { DashboardCanvas } from './dashboard/DashboardCanvas'
import { SlicerBar, Toolbar } from './dashboard/Toolbar'
import { DataVersionContext } from './live/dataVersion'
import { PerfPanel } from './live/PerfPanel'
import { useLiveFeed } from './live/useLiveFeed'

export default function App() {
  const dataVersion = useLiveFeed()
  return (
    <DataVersionContext.Provider value={dataVersion}>
      <div className="app">
        <Toolbar />
        <SlicerBar />
        <main>
          <DashboardCanvas />
        </main>
        <PerfPanel />
      </div>
    </DataVersionContext.Provider>
  )
}
