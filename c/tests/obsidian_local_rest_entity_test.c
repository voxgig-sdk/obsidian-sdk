// Generated instance test for the obsidian_local_rest entity.

#include "ctest.h"

int main(void) {
  ObsidianSDK* sdk = test_sdk(NULL, NULL);
  CHECK(sdk != NULL, "sdk constructed");

  Entity* e = obsidian_obsidian_local_rest(sdk, NULL);
  CHECK(e != NULL, "entity instance");
  CHECK_STR_EQ(e->vt->get_name(e), "obsidian_local_rest", "entity get_name");

  TEST_SUMMARY("obsidian_local_rest_entity");
}
