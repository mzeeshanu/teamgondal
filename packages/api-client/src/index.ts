// Typed client for the .NET API. The types come from its OpenAPI document:
//   1. run the API, 2. curl http://localhost:5231/openapi/v1.json -o packages/api-client/openapi.json
//   3. npm run generate -w @tg/api-client
import createClient from "openapi-fetch";
import type { components, paths } from "./schema";

export type ApiSchemas = components["schemas"];
export type ContentBundle = ApiSchemas["ContentBundle"];
export type ApiRaceEvent = ApiSchemas["RaceEvent"];
export type ApiDriver = ApiSchemas["Driver"];

export function createApiClient(baseUrl: string, fetchImpl: typeof fetch = fetch) {
  return createClient<paths>({ baseUrl, fetch: fetchImpl });
}
export type ApiClient = ReturnType<typeof createApiClient>;
