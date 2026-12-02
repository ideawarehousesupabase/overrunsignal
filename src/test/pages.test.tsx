// Integration: the business pages working together on shared frontend mock state.
import { describe, expect, it } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { renderApp } from './renderApp'
import { fake } from './firestoreFake'

const nav = (name: string) => within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name })
const tableRow = (text: string) => screen.getAllByRole('row').find((r) => r.textContent?.includes(text))
const selectProject = (id: string) => fireEvent.change(screen.getByLabelText('Project'), { target: { value: id } })

describe('Project Overview', () => {
  it('shows three drivers for School B and "Top drivers" when a project has fewer', async () => {
    renderApp('/overview', 'pm')
    expect(await screen.findByRole('heading', { name: 'Top three drivers' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'View supporting evidence →' })).toHaveLength(3)
    selectProject('school-a')
    expect(await screen.findByRole('heading', { name: 'Top drivers' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'View supporting evidence →' })).toHaveLength(2)
  })

  it('describes the score movement from the September score shown on the chart', async () => {
    renderApp('/overview', 'pm')
    expect(await screen.findByText(/since September/)).toBeInTheDocument()
  })

  it('opens the driver evidence in the Attribution Map', async () => {
    const { user } = renderApp('/overview', 'pm')
    await user.click((await screen.findAllByRole('link', { name: 'View supporting evidence →' }))[1])
    expect(await screen.findByRole('heading', { name: 'Attribution Map' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Change churn/, selected: true })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Supporting changes' })).toBeInTheDocument()
  })

  it('shows the retrospective diagnostic with a week slider', async () => {
    const { user } = renderApp('/overview', 'pm')
    await user.click(await screen.findByRole('tab', { name: 'Retrospective diagnostic' }))
    const slider = screen.getByLabelText(/Replay week/)
    fireEvent.change(slider, { target: { value: '5' } })
    expect(screen.getByText('Exposure in week 5')).toBeInTheDocument()
  })
})

describe('Decision Log', () => {
  it('adds, edits and closes a decision, recording evidence each time', async () => {
    const { user } = renderApp('/decisions', 'pm')
    await user.click(await screen.findByRole('button', { name: /Log a decision/ }))
    await user.type(screen.getByLabelText('Decision required'), 'Reception desk height')
    await user.type(screen.getByLabelText('Decision owner'), 'Head Teacher')
    await user.type(screen.getByLabelText('Linked programme activity'), 'Joinery package')
    await user.click(screen.getByRole('button', { name: 'Add to Decision Log' }))
    expect(tableRow('Reception desk height')).toHaveTextContent('D-18')
    expect(tableRow('Reception desk height')).toHaveTextContent('Upcoming')

    await user.click(within(tableRow('Reception desk height')!).getByRole('button', { name: 'Edit D-18' }))
    const owner = screen.getByLabelText('Decision owner')
    await user.clear(owner)
    await user.type(owner, 'Project Sponsor')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(tableRow('Reception desk height')).toHaveTextContent('Project Sponsor')

    await user.click(within(tableRow('Reception desk height')!).getByRole('button', { name: 'Close' }))
    expect(tableRow('Reception desk height')).toHaveTextContent('Closed')

    await user.click(screen.getByRole('button', { name: 'Reception desk height' }))
    const drawer = screen.getByRole('dialog', { name: 'Reception desk height' })
    expect(within(drawer).getByText(/Decision required logged/)).toBeInTheDocument()
    expect(within(drawer).getByText(/Decision edited/)).toBeInTheDocument()
    expect(within(drawer).getByText(/Decision closed/)).toBeInTheDocument()
  })

  it('validates dates instead of crashing when a date is cleared', async () => {
    const { user } = renderApp('/decisions', 'pm')
    await user.click(await screen.findByRole('button', { name: /Log a decision/ }))
    await user.type(screen.getByLabelText('Decision required'), 'Bad dates')
    await user.type(screen.getByLabelText('Decision owner'), 'Owner')
    await user.type(screen.getByLabelText('Linked programme activity'), 'Activity')
    fireEvent.change(screen.getByLabelText('Requested'), { target: { value: '' } })
    await user.click(screen.getByRole('button', { name: 'Add to Decision Log' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/requested and needed-by dates/i)
  })

  it('rejects a needed-by date before the requested date and a future closure date', async () => {
    const { user } = renderApp('/decisions', 'pm')
    await user.click(await screen.findByRole('button', { name: /Log a decision/ }))
    await user.type(screen.getByLabelText('Decision required'), 'X')
    await user.type(screen.getByLabelText('Decision owner'), 'Y')
    await user.type(screen.getByLabelText('Linked programme activity'), 'Z')
    fireEvent.change(screen.getByLabelText(/Needed by/), { target: { value: '2026-11-01' } })
    await user.click(screen.getByRole('button', { name: 'Add to Decision Log' }))
    expect(screen.getByRole('alert')).toHaveTextContent('cannot be before the requested date')
    fireEvent.change(screen.getByLabelText(/Needed by/), { target: { value: '2026-12-20' } })
    fireEvent.change(screen.getByLabelText(/^Closed/), { target: { value: '2026-12-15' } })
    await user.click(screen.getByRole('button', { name: 'Add to Decision Log' }))
    expect(screen.getByRole('alert')).toHaveTextContent('cannot be in the future')
  })

  it('filters by status, search and owner', async () => {
    const { user } = renderApp('/decisions', 'pm')
    await user.click(await screen.findByRole('tab', { name: /Overdue/ }))
    expect(screen.getAllByRole('row')).toHaveLength(1 + 3)
    await user.click(screen.getByRole('tab', { name: /All/ }))
    await user.type(screen.getByLabelText('Search decisions'), 'catering')
    expect(screen.getAllByRole('row')).toHaveLength(1 + 1)
    await user.clear(screen.getByLabelText('Search decisions'))
    await user.selectOptions(screen.getByLabelText('Filter by owner'), 'Council ICT Lead')
    expect(screen.getAllByRole('row')).toHaveLength(1 + 1)
  })

  it('does not keep an owner filter that does not exist on the newly selected project', async () => {
    const { user } = renderApp('/decisions', 'pm')
    await user.selectOptions(await screen.findByLabelText('Filter by owner'), 'Council ICT Lead')
    selectProject('school-a')
    await waitFor(() => expect(screen.queryByText('No decisions match these filters.')).not.toBeInTheDocument())
    expect(tableRow('ICT specification for classrooms')).toBeTruthy()
  })

  it('is read only for roles other than the Project Manager', async () => {
    renderApp('/decisions', 'sponsor')
    await screen.findByRole('heading', { name: 'Decision Log' })
    expect(screen.queryByRole('button', { name: /Log a decision/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument()
  })
})

describe('Intervention Register and Board Pack', () => {
  it('requires a rationale, records the Sponsor decision and carries it into the Board Pack', async () => {
    const { user } = renderApp('/interventions', 'sponsor')
    await user.click((await screen.findAllByRole('button', { name: 'Approve' }))[0])
    expect(screen.getByRole('alert')).toHaveTextContent('Record a rationale')
    await user.type(screen.getAllByPlaceholderText(/Why are you approving/)[0], 'Protects handover before term starts.')
    await user.click(screen.getAllByRole('button', { name: 'Approve' })[0])
    expect(screen.getByText(/Rationale: “Protects handover before term starts.”/)).toBeInTheDocument()

    await user.click(nav('Board Pack Preview'))
    const sponsorSection = (await screen.findByRole('heading', { name: /Sponsor decisions and recorded rationale/ })).parentElement!
    expect(sponsorSection).toHaveTextContent(/INT-01: approved by Test User.*Protects handover before term starts\./)
    expect(screen.getByText('Machine-drafted · pending approval')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Approve board pack/ }))
    expect(screen.queryByText('Machine-drafted · pending approval')).not.toBeInTheDocument()
    expect(screen.getByText(/Approved by Test User/)).toBeInTheDocument()
  })

  it('hides decision buttons from non-Sponsor roles', async () => {
    renderApp('/interventions', 'board')
    await screen.findByRole('heading', { name: 'Intervention Register' })
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
  })

  it('labels the quarterly period accurately', async () => {
    const { user } = renderApp('/board-pack', 'board')
    await user.click(await screen.findByRole('tab', { name: 'Quarterly' }))
    expect(screen.getByText(/three months to 30 November 2026/i)).toBeInTheDocument()
    expect(screen.queryByText(/Q3 2026\/27/)).not.toBeInTheDocument()
    expect(screen.getByText(/Aug 36 → Nov 61/)).toBeInTheDocument()
  })

  it('prints the board pack', async () => {
    const { user } = renderApp('/board-pack', 'board')
    await user.click(await screen.findByRole('button', { name: /Print \/ export PDF/ }))
    await waitFor(() => expect(window.print).toHaveBeenCalled())
  })
})

describe('Attribution Map', () => {
  it('falls back to the top driver for an unknown driver and selects from the lens grouping', async () => {
    const { user } = renderApp('/attribution?driver=nope', 'pm')
    expect(await screen.findByRole('option', { name: /Client decision latency/, selected: true })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /#4 Float erosion/ }))
    expect(screen.getByRole('option', { name: /Float erosion/, selected: true })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Supporting programme data' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: /Back to Project Overview/ }))
    expect(await screen.findByRole('heading', { level: 1, name: /School B/ })).toBeInTheDocument()
  })
})

describe('Project Setup & Assessment', () => {
  it('adds a governance body and saves the setup', async () => {
    const { user } = renderApp('/setup', 'pm')
    const before = (await screen.findAllByLabelText('Body or role')).length
    await user.click(screen.getByRole('button', { name: /Add body/ }))
    const bodies = screen.getAllByLabelText('Body or role')
    expect(bodies).toHaveLength(before + 1)
    await user.type(bodies[before], 'Head Teacher')
    await user.click(screen.getByRole('button', { name: 'Save project setup' }))
    expect(await screen.findByText(/Project setup saved/)).toBeInTheDocument()
  })

  it('validates instead of crashing when the baseline completion date is cleared', async () => {
    const { user } = renderApp('/setup', 'pm')
    fireEvent.change(await screen.findByLabelText('Baseline completion date'), { target: { value: '' } })
    await user.click(screen.getByRole('button', { name: 'Save project setup' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/baseline completion date/i)
  })

  it('has 24 Complexity Profiler questions and saves the reference class', async () => {
    const { user } = renderApp('/setup', 'pm')
    await user.click(await screen.findByRole('tab', { name: 'Complexity Profiler' }))
    expect(screen.getAllByRole('radiogroup')).toHaveLength(24)
    await user.click(within(screen.getAllByRole('radiogroup')[0]).getByRole('radio', { name: 'Very high' }))
    await user.click(screen.getByRole('tab', { name: 'Reference-Class Library' }))
    await user.click(screen.getByRole('radio', { name: 'Select RC-03' }))
    expect(screen.getByText(/Selected, not yet saved/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save assessment' }))
    expect(screen.getByText(/Selected \(already assigned\)/)).toBeInTheDocument()
  })
})

describe('Data Import', () => {
  it('imports a sample programme file and adds it to the history', async () => {
    const { user } = renderApp('/import', 'pm')
    await user.click(await screen.findByRole('button', { name: 'Programme update (P6 XER)' }))
    await user.click(screen.getByRole('button', { name: 'Import file' }))
    expect(await screen.findByText('Import summary', {}, { timeout: 4000 })).toBeInTheDocument()
    expect(tableRow('Programme_Update_Dec26.xer')).toHaveTextContent('Validated')
  })

  it('shows validation errors for the faulty CSV sample', async () => {
    const { user } = renderApp('/import', 'pm')
    await user.click(await screen.findByRole('button', { name: 'Cost report with errors (CSV)' }))
    await user.click(screen.getByRole('button', { name: 'Import file' }))
    expect(await screen.findByText(/Required column 'Forecast outturn' not found/, {}, { timeout: 4000 })).toBeInTheDocument()
  })

  it('rejects unsupported and empty files', async () => {
    const { user } = renderApp('/import', 'pm')
    // fireEvent bypasses the input's accept hint, as choosing "All files" or drag-and-drop does in a browser.
    const input = await screen.findByLabelText('Choose a file to import')
    fireEvent.change(input, { target: { files: [new File(['x'], 'notes.docx')] } })
    await user.click(screen.getByRole('button', { name: 'Import file' }))
    expect(await screen.findByText(/is not a supported format/)).toBeInTheDocument()
    fireEvent.change(input, { target: { files: [new File([], 'empty.xer')] } })
    await user.click(screen.getByRole('button', { name: 'Import file' }))
    expect(await screen.findByText(/file is empty/i)).toBeInTheDocument()
  })

  it('adds confirmed email-in decisions to the Decision Log with unique IDs', async () => {
    const { user } = renderApp('/import', 'pm')
    await user.click(await screen.findByRole('button', { name: 'Monthly report email (Email-in)' }))
    await user.click(screen.getByRole('button', { name: 'Import file' }))
    await user.click(await screen.findByRole('button', { name: 'Confirm selected' }, { timeout: 4000 }))
    await user.click(nav('Decision Log'))
    expect(await screen.findByText('Servery counter material')).toBeInTheDocument()
    expect(tableRow('Servery counter material')).toHaveTextContent('D-18')
    expect(tableRow('Staff car park barrier type')).toHaveTextContent('D-19')
    expect(tableRow('Classroom blind colour')).toBeUndefined()
  })

  it('does not record an import that finishes after the user has left the page', async () => {
    const { user } = renderApp('/import', 'pm')
    await user.click(await screen.findByRole('button', { name: 'Programme update (P6 XER)' }))
    await user.click(screen.getByRole('button', { name: 'Import file' }))
    // Leave during the validation step (after the upload bar completes), the last moment before it is recorded.
    expect(await screen.findByText('Validating and de-duplicating…', {}, { timeout: 3000 })).toBeInTheDocument()
    await user.click(nav('Decision Log'))
    await new Promise((r) => setTimeout(r, 1200))
    await user.click(nav('Data Import'))
    await screen.findByRole('heading', { name: 'Data Import' })
    expect(tableRow('Programme_Update_Dec26.xer')).toBeUndefined()
  })
})

describe('Firebase scope', () => {
  it('never writes business data to Firestore while using the pages', async () => {
    const { user } = renderApp('/decisions', 'pm')
    await user.click(within(tableRow('Catering fit-out layout')!).getByRole('button', { name: 'Close' }))
    await user.click(nav('Project Setup & Assessment'))
    await user.click(await screen.findByRole('button', { name: 'Save project setup' }))
    expect(fake.collections()).toEqual([])
  })
})
