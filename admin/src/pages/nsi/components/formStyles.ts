/** Red inset ring on invalid controls + Figma's 55% opacity for disabled inputs. */
export const invalid = 'aria-[invalid=true]:shadow-[inset_0_0_0_1px_var(--red-ink)] disabled:opacity-55';
/** Same treatment for controls rendered inside <TextField>/<Field> (apply on the wrapper). */
export const fieldInvalid =
  '[&_:is(input,textarea)[aria-invalid=true]]:shadow-[inset_0_0_0_1px_var(--red-ink)] [&_:is(input,textarea):disabled]:opacity-55';
