import { QinoConfigMarker } from "../data/globals";
import { loadFilesystemSource } from "../lib/content-source/load-filesystem-source";
import type { QinoConfig } from "../runtime/qino/init-qino";
import type { AnyQinoConfig } from "../types/config";
import { DUMMY_CONFIG, DUMMY_INSTANCE_ID } from "./dummy-config";

type MakeDummyQinoOptions = {
  instanceId?: symbol;
  config?: QinoConfig;
};

export function makeDummyQino({
  instanceId = DUMMY_INSTANCE_ID,
  config = DUMMY_CONFIG,
}: MakeDummyQinoOptions = {}) {
  return {
    [QinoConfigMarker]: {
      instanceId,
      loadContentSource: loadFilesystemSource,
      ...config,
    },
    defineCollection: (() => {}) as never,
    defineItem: (() => {}) as never,
    defineTree: (() => {}) as never,
  } as AnyQinoConfig;
}
