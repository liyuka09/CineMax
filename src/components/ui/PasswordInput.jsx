import { Eye, EyeOff } from 'lucide-react'
import usePasswordVisibility from '../../hooks/usePasswordVisibility'

export default function PasswordInput(props) {
  const { visible, toggleVisibility } = usePasswordVisibility()

  return (
    <>
      <input {...props} type={visible ? 'text' : 'password'} className="password-input" />
      <button
        className="password-toggle"
        type="button"
        onClick={toggleVisibility}
        aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
        aria-pressed={visible}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </>
  )
}
