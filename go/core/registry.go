package core

var UtilityRegistrar func(u *Utility)

var NewBaseFeatureFunc func() Feature

var NewDebugFeatureFunc func() Feature

var NewIdempotencyFeatureFunc func() Feature

var NewMetricsFeatureFunc func() Feature

var NewPagingFeatureFunc func() Feature

var NewRatelimitFeatureFunc func() Feature

var NewRetryFeatureFunc func() Feature

var NewStationFeatureFunc func() Feature

var NewTestFeatureFunc func() Feature

var NewTimeoutFeatureFunc func() Feature

var NewActiveEntityFunc func(client *ObsidianSDK, entopts map[string]any) ObsidianEntityBase

var NewCommandEntityFunc func(client *ObsidianSDK, entopts map[string]any) ObsidianEntityBase

var NewMcpEntityFunc func(client *ObsidianSDK, entopts map[string]any) ObsidianEntityBase

var NewObsidianLocalRestEntityFunc func(client *ObsidianSDK, entopts map[string]any) ObsidianEntityBase

var NewOpenEntityFunc func(client *ObsidianSDK, entopts map[string]any) ObsidianEntityBase

var NewOpenapiEntityFunc func(client *ObsidianSDK, entopts map[string]any) ObsidianEntityBase

var NewSearchEntityFunc func(client *ObsidianSDK, entopts map[string]any) ObsidianEntityBase

var NewSystemEntityFunc func(client *ObsidianSDK, entopts map[string]any) ObsidianEntityBase

var NewTagEntityFunc func(client *ObsidianSDK, entopts map[string]any) ObsidianEntityBase

var NewVaultEntityFunc func(client *ObsidianSDK, entopts map[string]any) ObsidianEntityBase

