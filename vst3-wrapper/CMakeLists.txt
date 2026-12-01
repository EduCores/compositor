cmake_minimum_required(VERSION 3.22)
project(CompositorV1 VERSION 1.0.0)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

include(FetchContent)
FetchContent_Declare(
    JUCE
    GIT_REPOSITORY https://github.com/juce-framework/JUCE.git
    GIT_TAG 8.0.6
    GIT_SHALLOW TRUE
)
FetchContent_MakeAvailable(JUCE)

# Empaquetar los archivos web de la carpeta padre dentro del binario VST3
set(WEB_ROOT "${CMAKE_CURRENT_SOURCE_DIR}/..")
juce_add_binary_data(CompositorWebAssets
    NAMESPACE WebAssets
    SOURCES
        "${WEB_ROOT}/index.html"
        "${WEB_ROOT}/studio.css"
        "${WEB_ROOT}/liquid-glass.css"
        "${WEB_ROOT}/studio-theory.js"
        "${WEB_ROOT}/studio-audio.js"
        "${WEB_ROOT}/studio-ui.js"
        "${WEB_ROOT}/studio-compose.js"
        "${WEB_ROOT}/studio-pro.js"
        "${WEB_ROOT}/studio-lab.js"
        "${WEB_ROOT}/studio-daw-bridge.js"
        "${WEB_ROOT}/studio-ai.js"
        "${WEB_ROOT}/studio-poly3d.js"
        "${WEB_ROOT}/studio-icons.js"
        "${WEB_ROOT}/studio-i18n.js"
        "${WEB_ROOT}/icon.svg"
        "${WEB_ROOT}/manifest.webmanifest"
)

juce_add_plugin(CompositorV1
    COMPANY_NAME "EduCores"
    PLUGIN_MANUFACTURER_CODE EdCr
    PLUGIN_CODE Cmp1
    FORMATS VST3 Standalone
    PRODUCT_NAME "Compositor v1"
    IS_SYNTH TRUE
    NEEDS_MIDI_INPUT TRUE
    NEEDS_MIDI_OUTPUT TRUE
    PRODUCES_MIDI_OUT TRUE
    IS_MIDI_EFFECT FALSE
    EDITOR_WANTS_KEYBOARD_FOCUS TRUE
    COPY_PLUGIN_AFTER_BUILD FALSE
)

target_sources(CompositorV1 PRIVATE
    Source/PluginProcessor.h
    Source/PluginProcessor.cpp
    Source/PluginEditor.h
    Source/PluginEditor.cpp
)

target_compile_definitions(CompositorV1 PUBLIC
    JUCE_WEB_BROWSER=1
    JUCE_USE_CURL=0
    JUCE_VST3_CAN_REPLACE_VST2=0
    JUCE_USE_WIN_WEBVIEW2_WITH_STATIC_LINKING=1
    COMPOSITOR_DEV_WEB_ROOT="${WEB_ROOT}"
)

target_link_libraries(CompositorV1
    PRIVATE
        CompositorWebAssets
        juce::juce_audio_utils
        juce::juce_gui_extra
    PUBLIC
        juce::juce_recommended_config_flags
        juce::juce_recommended_lto_flags
        juce::juce_recommended_warning_flags
)

