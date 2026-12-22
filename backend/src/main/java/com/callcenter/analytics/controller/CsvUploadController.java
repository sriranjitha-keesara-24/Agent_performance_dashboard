package com.callcenter.analytics.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.callcenter.analytics.dto.UploadResult;
import com.callcenter.analytics.service.CsvUploadService;

@RestController
@RequestMapping("/api/calls")
public class CsvUploadController {

    private final CsvUploadService service;

    public CsvUploadController(CsvUploadService service) {
        this.service = service;
    }

    @PostMapping("/upload")
    public UploadResult upload(@RequestParam("file") MultipartFile file) {
        return service.upload(file);
    }
}