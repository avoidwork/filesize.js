// Compile with: tsc --strict --noEmit --module NodeNext tests/types/output-union.ts
import { filesize, partial, type FilesizeArray, type FilesizeObject, type FilesizeOptions } from "filesize";

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type Expect<T extends true> = T;

declare const mixed: "object" | "exponent";
declare const optional: { output?: "array" };
declare const optionalUnion: { output?: "array" | "object" };
declare const options: FilesizeOptions;
declare const conditionalOptions: { round: number } | { output: "object" };

const mixedResult = filesize(1024, { output: mixed });
const partialResult = partial({ output: mixed })(1024);
const optionalResult = filesize(1024, optional);
const optionalUnionResult = partial(optionalUnion)(1024);
const broadResult = filesize(1024, options);
const conditionalResult = filesize(1024, conditionalOptions);
const objectResult = filesize(1024, { output: "object" });
const defaultResult = filesize(1024);

// Passing undefined selects the runtime default when the compiler permits it.
// With exact optional properties, no object satisfies this intersection.
declare const explicitUndefined: FilesizeOptions & { output: undefined };
filesize(1024, explicitUndefined) satisfies string;
partial(explicitUndefined)(1024) satisfies string;

export type ReturnTypeChecks = [
  Expect<Equal<typeof mixedResult, FilesizeObject | number>>,
  Expect<Equal<typeof partialResult, FilesizeObject | number>>,
  Expect<Equal<typeof optionalResult, FilesizeArray | string>>,
  Expect<Equal<typeof optionalUnionResult, FilesizeArray | FilesizeObject | string>>,
  Expect<Equal<typeof broadResult, FilesizeArray | FilesizeObject | number | string>>,
  Expect<Equal<typeof conditionalResult, string | FilesizeObject>>,
  Expect<Equal<typeof objectResult, FilesizeObject>>,
  Expect<Equal<typeof defaultResult, string>>,
];
