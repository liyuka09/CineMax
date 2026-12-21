import { useState } from 'react'

export default function usePasswordVisibility() {
  const [visible, setVisible] = useState(false)
  const toggleVisibility = () => setVisible((current) => !current)

  return { visible, toggleVisibility }
}
