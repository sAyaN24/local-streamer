// Floating-label input: the label rests inside the empty field and moves up on
// focus or once there is a value. The single-space placeholder is what lets
// :placeholder-shown detect an empty input.
export default function Field({ label, ...props }) {
  return (
    <label className="relative block">
      <input {...props} placeholder=" " className="field peer" />
      <span className="field-label peer-placeholder-shown:top-4 peer-placeholder-shown:text-[17px] peer-placeholder-shown:leading-6 peer-focus:top-2 peer-focus:text-xs peer-focus:leading-4">
        {label}
      </span>
    </label>
  )
}
