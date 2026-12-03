import logo from '../assets/logo.png'

export default function BrandLogo({ className = '', size, alt = '' }) {
  return (
    <img
      src={logo}
      alt={alt}
      width={size}
      height={size}
      className={`cp-brand-logo ${className}`.trim()}
      draggable="false"
    />
  )
}
