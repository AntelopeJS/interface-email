import type { JsonObject, TemplateEmailParams } from "../src/index";

type Accepts<Target, Value> = [Value] extends [Target] ? true : false;
type Not<Flag extends boolean> = Flag extends true ? false : true;
type IsAny<Value> = 0 extends 1 & Value ? true : false;
type TemplateVariables = TemplateEmailParams["variables"];

interface InterfaceTyped {
  name: string;
}

true satisfies Accepts<JsonObject, { firstName?: string }>;
true satisfies Accepts<JsonObject, { firstName: string | undefined }>;
true satisfies Accepts<
  JsonObject,
  { tags: string[]; nested: { count: number } }
>;
true satisfies Accepts<JsonObject | undefined, TemplateVariables>;
true satisfies Accepts<TemplateVariables, JsonObject | undefined>;
true satisfies Not<IsAny<TemplateVariables>>;
true satisfies Not<IsAny<NonNullable<TemplateVariables>[string]>>;
true satisfies Accepts<
  TemplateEmailParams["recipientVariables"],
  Record<string, { n?: number }>
>;
true satisfies Not<Accepts<JsonObject, { sentAt: Date }>>;
true satisfies Not<Accepts<JsonObject, { attachment: Buffer }>>;
true satisfies Not<Accepts<JsonObject, { render: () => string }>>;
true satisfies Not<Accepts<JsonObject, InterfaceTyped>>;
