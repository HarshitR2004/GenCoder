import { useState, useEffect } from 'react'
import Button from '../ui/Button'
import Select from '../ui/Select'
import { Card, CardContent } from '../ui/Card'

const StarterCodeSelector = ({ onStarterCodeSelect }) => {
  const [inputTypeOptions, setInputTypeOptions] = useState([])
  const [outputTypeOptions, setOutputTypeOptions] = useState([])
  const [inputType, setInputType] = useState()
  const [numInputs, setNumInputs] = useState(1)
  const [outputType, setOutputType] = useState()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const typeOptions = [
      { value: 'int', label: 'Integer' },
      { value: 'string', label: 'String' }
    ]
    setInputTypeOptions(typeOptions)
    setOutputTypeOptions(typeOptions)
  }, [])

  const handleLoadStarterCode = async () => {
    if (!inputType || !outputType || !numInputs) return

    setLoading(true)
    try {
      const config = { inputType, numInputs, outputType }
      onStarterCodeSelect(config.inputType, config.numInputs, config.outputType)
    } catch (error) {
      console.error('Error loading starter code:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="mb-6 border-0 shadow-lg hover:shadow-xl transition-all duration-200">
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row md:items-end gap-4">
          <div className="flex flex-row flex-wrap justify-center gap-4 w-full">
            
            <Select
              label="Input Type"
              value={inputType}
              onChange={(e) => setInputType(e.target.value)}
              options={[
                { value: '', label: 'Choose input type...' },
                ...inputTypeOptions,
              ]}
              className="bg-white dark:bg-slate-800"
            />

            <Select
              label="Number of Inputs"
              value={numInputs}
              onChange={(e) => setNumInputs(parseInt(e.target.value))}
              options={Array.from({ length: 5 }, (_, i) => ({
                value: i + 1,
                label: `${i + 1}`,
              }))}
              className="bg-white dark:bg-slate-800"
            />

            <Select
              label="Output Type"
              value={outputType}
              onChange={(e) => setOutputType(e.target.value)}
              options={[
                { value: '', label: 'Choose output type...' },
                ...outputTypeOptions,
              ]}
              className="bg-white dark:bg-slate-800"
            />
          </div>

          <Button
            variant="primary"
            onClick={handleLoadStarterCode}
            disabled={!inputType || !outputType || loading}
            loading={loading}
            className="bg-black"
          >
            {loading ? 'Generating...' : 'Generate Templates'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default StarterCodeSelector

